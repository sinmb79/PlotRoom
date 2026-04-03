import { CreateSiteForm } from "@/components/sites/create-site-form";
import { templateCatalog } from "@/features/templates/catalog";

export default function NewSitePage() {
  return (
    <CreateSiteForm templates={templateCatalog} />
  );
}
