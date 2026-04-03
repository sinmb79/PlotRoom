import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";

export async function requireAuthenticatedUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("로그인이 필요합니다.");
  }

  return { supabase, user };
}

export async function requireSiteOwner(siteId: string) {
  const { supabase, user } = await requireAuthenticatedUser();
  const { data: site, error } = await supabase
    .from("sites")
    .select("id, slug, user_id")
    .eq("id", siteId)
    .single();

  if (error || !site || site.user_id !== user.id) {
    throw new Error("해당 사이트를 수정할 권한이 없습니다.");
  }

  return { supabase, user, site };
}

export function revalidateSitePaths(slug: string, siteId: string) {
  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/sites/${siteId}/editor`);
  revalidatePath(`/s/${slug}`);
  revalidatePath(`/s/${slug}`, "layout");
}
