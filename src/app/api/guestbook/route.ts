import { createHash } from "node:crypto";

import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { sanitizePlainText } from "@/lib/utils/content";

const rateLimitStore = new Map<string, number>();
const WINDOW_MS = 60_000;

export async function POST(request: Request) {
  const formData = await request.formData();
  const siteSlug = sanitizePlainText(String(formData.get("siteSlug") ?? ""), 64);
  const authorName = sanitizePlainText(String(formData.get("authorName") ?? ""), 40);
  const content = sanitizePlainText(String(formData.get("content") ?? ""), 500);
  const honeypot = String(formData.get("website") ?? "");

  if (!siteSlug) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  if (honeypot) {
    return NextResponse.redirect(new URL(`/s/${siteSlug}`, request.url));
  }

  if (!authorName || !content) {
    return NextResponse.redirect(new URL(`/s/${siteSlug}`, request.url));
  }

  const forwardedFor = request.headers.get("x-forwarded-for") ?? "unknown";
  const ip = forwardedFor.split(",")[0]?.trim() ?? "unknown";
  const ipHash = createHash("sha256").update(ip).digest("hex");
  const lastRequestedAt = rateLimitStore.get(ipHash);

  if (lastRequestedAt && Date.now() - lastRequestedAt < WINDOW_MS) {
    return NextResponse.redirect(new URL(`/s/${siteSlug}`, request.url));
  }

  rateLimitStore.set(ipHash, Date.now());

  const supabase = await createClient();
  const { data: site } = await supabase
    .from("sites")
    .select("id, slug")
    .eq("slug", siteSlug)
    .single();

  if (!site) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  await supabase.from("guestbook_entries").insert({
    site_id: site.id,
    author_name: authorName,
    content,
    honeypot: "",
    ip_hash: ipHash,
  });

  return NextResponse.redirect(new URL(`/s/${site.slug}`, request.url));
}
