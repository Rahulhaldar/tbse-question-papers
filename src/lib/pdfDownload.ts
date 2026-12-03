import type { PaperRecord } from "@/types/paper";

/**
 * Downloads a PDF directly from the GitHub-hosted CDN/Pages URL with its exact filename.
 * Uses fetch + Blob URL so cross-origin `download` filenames work reliably on mobile & desktop,
 * falling back to raw.githubusercontent.com (octet-stream) if CORS/network fetch fails.
 */
export async function downloadPdfDirect(paper: PaperRecord): Promise<void> {
  const candidates = [paper.cdnUrl, paper.pdfUrl, paper.rawUrl].filter(Boolean);

  for (const url of candidates) {
    try {
      const response = await fetch(url, { mode: "cors" });
      if (!response.ok) continue;
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);

      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = paper.filename;
      anchor.style.display = "none";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
      return;
    } catch {
      // Try next mirror URL
    }
  }

  window.open(paper.rawUrl || paper.pdfUrl, "_blank", "noopener,noreferrer");
}
