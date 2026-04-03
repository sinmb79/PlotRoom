import { notFound } from "next/navigation";

import { EditorShell } from "@/components/sites/editor-shell";
import { getSiteEditorSnapshot } from "@/features/sites/queries";

type EditorPageProps = {
  params: Promise<{
    siteId: string;
  }>;
  searchParams?: Promise<{
    pageId?: string;
  }>;
};

export default async function EditorPage({
  params,
  searchParams,
}: EditorPageProps) {
  const { siteId } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const snapshot = await getSiteEditorSnapshot(siteId);

  if (snapshot.error?.code === "PGRST116" || !snapshot.site) {
    notFound();
  }

  return (
    <EditorShell
      snapshot={snapshot}
      selectedPageId={resolvedSearchParams?.pageId}
    />
  );
}
