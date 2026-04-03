import { redirect } from "next/navigation";

import { AuthForm } from "@/components/auth/auth-form";
import { loginAction } from "@/features/auth/actions";
import { getCurrentUser } from "@/lib/auth/session";

export default async function LoginPage() {
  const user = await getCurrentUser();

  if (user) {
    redirect("/dashboard");
  }

  return (
    <AuthForm
      action={loginAction}
      title="다시 들어오기"
      description="이 방은 로그인 이후부터 진짜 모양을 갖기 시작합니다. 우선 계정에 들어와 편집 셸을 열어 두세요."
      submitLabel="로그인"
      pendingLabel="로그인 중..."
      footerLabel="처음 오셨나요?"
      footerHref="/signup"
      footerLinkText="회원가입"
      fields={[
        {
          id: "email",
          label: "이메일",
          name: "email",
          type: "email",
          placeholder: "you@example.com",
        },
        {
          id: "password",
          label: "비밀번호",
          name: "password",
          type: "password",
          placeholder: "8자 이상 입력",
        },
      ]}
    />
  );
}
