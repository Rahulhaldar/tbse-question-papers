# TBSE Question Papers — Free Online Library

A unified single-repository solution for TBSE Class 10 and Class 12 previous-year question papers:

- **Frontend (Vercel):** Mobile-first Next.js + TypeScript + Tailwind CSS app at the repository root (`src/`, `public/pdfjs/`), with `.vercelignore` excluding `pdfs/` and `downloads/` so no PDFs are duplicated inside Vercel.
- **PDF & ZIP Storage (GitHub + GitHub Pages CDN):** All 66 verified PDFs (`pdfs/class-10/`, `pdfs/class-12/`) and full class ZIP archives (`downloads/`) live in this public repository and are served via GitHub Pages / GitHub Raw.

## Local Development

```bash
npm install
npm run dev
```

## Updating Papers

1. Add standardized PDFs into `pdfs/class-10/<year>/` or `pdfs/class-12/<year>/`
2. Run `python scripts/generate_papers_json.py` to rebuild `data/papers.json` and `downloads/*.zip`
3. Push to `main` — GitHub Actions publishes the PDF/ZIP assets to GitHub Pages and Vercel automatically builds & deploys the Next.js site.
