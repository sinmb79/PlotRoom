"use server";

import { redirect } from "next/navigation";

import type { AuthFormState } from "@/features/auth/form-state";
import { loginSchema, signupSchema } from "@/features/auth/form-state";
import { createClient } from "@/lib/supabase/server";

export async function loginAction(
  _prevState: AuthFormState | undefined,
  formData: FormData,
): Promise<AuthFormState | undefined> {
  const validated = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!validated.success) {
    return {
      errors: validated.error.flatten().fieldErrors,
      message: "입력값을 다시 확인해 주세요.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(validated.data);

  if (error) {
    return {
      message: "로그인에 실패했습니다. 이메일과 비밀번호를 확인해 주세요.",
    };
  }

  redirect("/dashboard");
}

export async function signupAction(
  _prevState: AuthFormState | undefined,
  formData: FormData,
): Promise<AuthFormState | undefined> {
  const validated = signupSchema.safeParse({
    displayName: formData.get("displayName"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!validated.success) {
    return {
      errors: validated.error.flatten().fieldErrors,
      message: "입력값을 다시 확인해 주세요.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: validated.data.email,
    password: validated.data.password,
    options: {
      data: {
        display_name: validated.data.displayName,
      },
    },
  });

  if (error) {
    return {
      message: "회원가입에 실패했습니다. 이미 사용 중인 이메일인지 확인해 주세요.",
    };
  }

  redirect("/dashboard");
}

export async function logoutAction() {
  const supabase = await createClient();

  await supabase.auth.signOut();

  redirect("/login");
}
