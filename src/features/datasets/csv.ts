export type ParsedTable = {
  headers: string[];
  rows: Array<Record<string, string>>;
};

export type DatasetColumn = {
  key: string;
  label: string;
  type: "text" | "number" | "date";
};

export function parseDelimitedText(input: string): ParsedTable {
  const normalized = input.replace(/\r\n/g, "\n").trim();

  if (!normalized) {
    return { headers: [], rows: [] };
  }

  const delimiter = normalized.includes("\t") ? "\t" : ",";
  const lines = splitCsvLines(normalized);

  if (lines.length === 0) {
    return { headers: [], rows: [] };
  }

  const headers = splitCsvRow(lines[0], delimiter).map((cell, index) => {
    const trimmed = cell.trim();

    return trimmed || `column_${index + 1}`;
  });

  const rows = lines.slice(1).filter(Boolean).map((line) => {
    const values = splitCsvRow(line, delimiter);

    return Object.fromEntries(
      headers.map((header, index) => [header, values[index]?.trim() ?? ""]),
    );
  });

  return { headers, rows };
}

export function inferColumns(table: ParsedTable): DatasetColumn[] {
  return table.headers.map((header) => {
    const key = header
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || "column";

    const values = table.rows
      .map((row) => row[header])
      .filter((value) => value !== undefined && value !== "");

    return {
      key,
      label: header,
      type: inferColumnType(values),
    };
  });
}

export function rowsToJson(
  rows: Array<Record<string, string>>,
  columns: DatasetColumn[],
) {
  return rows.map((row) =>
    Object.fromEntries(
      columns.map((column) => [
        column.key,
        coerceValue(row[column.label] ?? "", column.type),
      ]),
    ),
  );
}

function inferColumnType(values: string[]): DatasetColumn["type"] {
  if (values.length === 0) {
    return "text";
  }

  if (values.every((value) => !Number.isNaN(Number(value)))) {
    return "number";
  }

  if (
    values.every((value) => {
      const timestamp = Date.parse(value);
      return !Number.isNaN(timestamp);
    })
  ) {
    return "date";
  }

  return "text";
}

function coerceValue(value: string, type: DatasetColumn["type"]) {
  if (value === "") {
    return "";
  }

  if (type === "number") {
    const parsed = Number(value);
    return Number.isNaN(parsed) ? value : parsed;
  }

  if (type === "date") {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime())
      ? value
      : parsed.toISOString().slice(0, 10);
  }

  return value;
}

function splitCsvLines(input: string) {
  const lines: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    const nextChar = input[index + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        current += '"';
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (char === "\n" && !inQuotes) {
      lines.push(current);
      current = "";
      continue;
    }

    current += char;
  }

  if (current) {
    lines.push(current);
  }

  return lines;
}

function splitCsvRow(input: string, delimiter: string) {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    const nextChar = input[index + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        current += '"';
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (char === delimiter && !inQuotes) {
      cells.push(current);
      current = "";
      continue;
    }

    current += char;
  }

  cells.push(current);

  return cells;
}
