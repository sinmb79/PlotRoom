import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SiteContent } from "@/components/blocks/site-content";
import { getPublicSiteSnapshot } from "@/features/public/queries";

type PublicSiteSubPageProps = {
  params: Promise<{
    slug: string;
    pageSlug: string;
  }>;
};

export async function generateMetadata({
  params,
}: PublicSiteSubPageProps): Promise<Metadata> {
  const { slug, pageSlug } = await params;
  const snapshot = await getPublicSiteSnapshot(slug, pageSlug);

  if (!snapshot.site || !snapshot.currentPage) {
    return {
      title: "PlotRoom",
    };
  }

  return {
    title: `${snapshot.currentPage.title} | ${snapshot.site.title}`,
    description: snapshot.site.subtitle || snapshot.currentPage.title,
  };
}

export default async function PublicSiteSubPage({
  params,
}: PublicSiteSubPageProps) {
  const { slug, pageSlug } = await params;
  const snapshot = await getPublicSiteSnapshot(slug, pageSlug);

  if (!snapshot.site || !snapshot.currentPage) {
    notFound();
  }

  return (
    <main className="min-h-[calc(100vh-73px)] bg-[linear-gradient(180deg,rgba(255,255,255,0.45),rgba(255,255,255,0))] px-6 py-8">
      <SiteContent
        site={snapshot.site}
        pages={snapshot.pages}
        currentPage={snapshot.currentPage}
        blocks={snapshot.blocks}
        datasets={snapshot.datasets}
        dataSources={snapshot.dataSources}
        datasetRows={snapshot.datasetRows}
        guestbookEntries={snapshot.guestbookEntries}
        allowGuestbookEntry
      />
    </main>
  );
}
