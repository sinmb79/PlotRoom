import { redirect } from "next/navigation";

import { AuthForm } from "@/components/auth/auth-form";
import { signupAction } from "@/features/auth/actions";
import { getCurrentUser } from "@/lib/auth/session";

export default async function SignupPage() {
  const user = await getCurrentUser();

  if (user) {
    redirect("/dashboard");
  }

  return (
    <AuthForm
      action={signupAction}
      title="처음 방 만들기"
      description="아직 아무것도 꾸미지 않아도 괜찮습니다. 먼저 계정을 만들고, 템플릿에서 시작할 자격만 확보하면 됩니다."
      submitLabel="회원가입"
      pendingLabel="가입 중..."
      footerLabel="이미 계정이 있나요?"
      footerHref="/login"
      footerLinkText="로그인"
      fields={[
        {
          id: "displayName",
          label: "이름",
          name: "displayName",
          type: "text",
          placeholder: "표시할 이름",
        },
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
