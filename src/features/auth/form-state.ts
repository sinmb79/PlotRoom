import { z } from "zod";

export const loginSchema = z.object({
  email: z.email("올바른 이메일을 입력해 주세요.").trim(),
  password: z.string().min(8, "비밀번호는 8자 이상이어야 합니다."),
});

export const signupSchema = loginSchema.extend({
  displayName: z
    .string()
    .trim()
    .min(2, "이름은 2자 이상이어야 합니다.")
    .max(60, "이름은 60자 이하여야 합니다."),
});

export type AuthFormState = {
  errors?: Record<string, string[] | undefined>;
  message?: string;
};
