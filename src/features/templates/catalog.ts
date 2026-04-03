import classicTemplate from "../../../templates/classic-minihome.template.json";
import dataProfileTemplate from "../../../templates/data-profile.template.json";
import projectShowcaseTemplate from "../../../templates/project-showcase.template.json";

import type { TemplateDefinition } from "@/features/templates/types";

const rawTemplates = [
  classicTemplate,
  dataProfileTemplate,
  projectShowcaseTemplate,
];

export const templateCatalog = rawTemplates as TemplateDefinition[];

export const templateIds = templateCatalog.map((template) => template.templateId);

export function getTemplateById(templateId: string) {
  return templateCatalog.find((template) => template.templateId === templateId);
}
