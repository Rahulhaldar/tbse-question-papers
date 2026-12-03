#!/usr/bin/env node
/**
 * Syncs paper metadata and ZIP archive descriptors from ./data/papers.json
 * (or the public GitHub repository) into src/data/papers.json without duplicating PDFs.
 */

import fs from "node:fs";
import path from "node:path";

const LOCAL_REPO_JSON = path.resolve(process.cwd(), "data", "papers.json");
const SOURCE_JSON_URL =
  "https://raw.githubusercontent.com/Rahulhaldar/tbse-question-papers/main/data/papers.json";

const PAGES_BASE = "https://rahulhaldar.github.io/tbse-question-papers";
const RAW_BASE =
  "https://raw.githubusercontent.com/Rahulhaldar/tbse-question-papers/main";
const CDN_BASE =
  "https://cdn.jsdelivr.net/gh/Rahulhaldar/tbse-question-papers@main";

const OUT_PATH = path.resolve(process.cwd(), "src", "data", "papers.json");

async function loadSourceCatalog() {
  if (fs.existsSync(LOCAL_REPO_JSON)) {
    return JSON.parse(fs.readFileSync(LOCAL_REPO_JSON, "utf-8"));
  }

  const res = await fetch(SOURCE_JSON_URL, { cache: "no-store" });
  if (res.ok) {
    return await res.json();
  }

  throw new Error("Unable to load source data/papers.json.");
}

function mapArchive(archive) {
  if (!archive || !archive.zipPath) return undefined;
  const cleanZipPath = String(archive.zipPath).replace(/^\/+/, "");
  return {
    ...archive,
    zipUrl: `${PAGES_BASE}/${cleanZipPath}`,
    rawZipUrl: `${RAW_BASE}/${cleanZipPath}`,
  };
}

async function main() {
  const source = await loadSourceCatalog();
  const papers = (source.papers || []).map((paper) => {
    const cleanPath = String(paper.pdfPath || "").replace(/^\/+/, "");
    return {
      ...paper,
      pdfUrl: `${PAGES_BASE}/${cleanPath}`,
      rawUrl: `${RAW_BASE}/${cleanPath}`,
      cdnUrl: `${CDN_BASE}/${cleanPath}`,
    };
  });

  const archives = {};
  if (source.archives?.class10) {
    archives.class10 = mapArchive(source.archives.class10);
  }
  if (source.archives?.class12) {
    archives.class12 = mapArchive(source.archives.class12);
  }

  const catalog = {
    title: source.title || "TBSE Question Papers",
    generatedAt: source.generatedAt || new Date().toISOString(),
    sourceRepo: "https://github.com/Rahulhaldar/tbse-question-papers",
    totalPapers: papers.length,
    archives,
    papers,
  };

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, `${JSON.stringify(catalog, null, 2)}\n`, "utf-8");
  console.log(`Synced ${papers.length} papers and ${Object.keys(archives).length} ZIP archives into ${OUT_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
