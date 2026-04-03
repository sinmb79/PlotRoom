import { z } from "zod";

import { templateIds } from "@/features/templates/catalog";

export const createSiteSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "사이트 제목을 입력해 주세요.")
    .max(80, "사이트 제목은 80자 이하여야 합니다."),
  subtitle: z
    .string()
    .trim()
    .max(160, "소개 문구는 160자 이하여야 합니다.")
    .optional()
    .or(z.literal("")),
  slug: z
    .string()
    .trim()
    .regex(
      /^[a-z0-9-]{3,40}$/,
      "슬러그는 영문 소문자, 숫자, 하이픈만 사용해 3~40자로 입력해 주세요.",
    ),
  templateId: z
    .string()
    .refine((value) => templateIds.includes(value), "템플릿을 선택해 주세요."),
});

export type CreateSiteFormState = {
  errors?: Record<string, string[] | undefined>;
  message?: string;
};
