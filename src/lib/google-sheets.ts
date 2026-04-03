export type ParsedGoogleSheet = {
  spreadsheetId: string;
  gid: string;
  fetchUrl: string;
};

const GOOGLE_SHEETS_HOST = "docs.google.com";

export function parseGoogleSheetUrl(url: string): ParsedGoogleSheet | null {
  const trimmed = url.trim();

  if (!trimmed) {
    return null;
  }

  let parsed: URL;

  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.hostname !== GOOGLE_SHEETS_HOST) {
    return null;
  }

  const idMatch = parsed.pathname.match(/^\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);

  if (!idMatch) {
    return null;
  }

  const spreadsheetId = idMatch[1];
  const hashGidMatch = parsed.hash.match(/gid=(\d+)/);
  const queryGid = parsed.searchParams.get("gid");
  const gid = hashGidMatch?.[1] ?? queryGid ?? "0";
  const fetchUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=csv&gid=${gid}`;

  return {
    spreadsheetId,
    gid,
    fetchUrl,
  };
}
