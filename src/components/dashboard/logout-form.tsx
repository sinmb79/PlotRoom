import { logoutAction } from "@/features/auth/actions";

export function LogoutForm() {
  return (
    <form action={logoutAction}>
      <button
        type="submit"
        className="rounded-full border border-black/10 px-4 py-2 text-sm font-medium text-[var(--muted-ink)] transition hover:border-black/20 hover:bg-white"
      >
        로그아웃
      </button>
    </form>
  );
}
