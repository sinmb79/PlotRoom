"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type SidebarLinkProps = {
  href: string;
  label: string;
  hint: string;
};

export function SidebarLink({ href, label, hint }: SidebarLinkProps) {
  const pathname = usePathname();
  const isActive = pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      className={`block rounded-[1.5rem] border px-4 py-4 transition ${
        isActive
          ? "border-[var(--accent-strong)] bg-white text-[var(--ink)] shadow-[0_12px_32px_rgba(35,31,24,0.08)]"
          : "border-transparent text-[var(--muted-ink)] hover:border-black/10 hover:bg-white/70"
      }`}
    >
      <p className="text-sm font-semibold">{label}</p>
      <p className="mt-1 text-xs leading-5">{hint}</p>
    </Link>
  );
}
