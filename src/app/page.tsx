import PaperArchiveClient from "@/components/PaperArchiveClient";
import catalogData from "@/data/papers.json";
import type { PapersCatalog } from "@/types/paper";

export const dynamic = "force-static";

export default function HomePage() {
  const catalog = catalogData as PapersCatalog;

  return (
    <PaperArchiveClient
      papers={catalog.papers}
      archives={catalog.archives}
    />
  );
}
