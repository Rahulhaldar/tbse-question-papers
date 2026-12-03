# TBSE Question Papers — Free Online Library

A free, static, responsive archive of Tripura Board of Secondary Education (TBSE) Class 10 and Class 12 previous-year examination question papers, hosted via GitHub Pages.

## Features

- Browse **Class 10** and **Class 12** question papers
- Filter by **Year**, **Subject**, **Odd Examination**, **Even Examination**, and **Other Examination**
- Instant search across subject name, examination year, paper code, and filename
- Built-in browser **PDF preview modal** with **Download PDF** and **Open in New Tab** actions
- Dynamic metadata loaded from `data/papers.json` (no hardcoded listings)
- Automated metadata refresh and GitHub Pages deployment via GitHub Actions

## Project Structure

```
TBSE-Question-Papers/
├── index.html
├── .nojekyll
├── .github/workflows/deploy.yml
├── assets/
│   ├── css/style.css
│   ├── js/app.js
│   └── images/favicon.svg
├── data/
│   └── papers.json
├── pdfs/
│   ├── class-10/
│   │   ├── 2019/
│   │   ├── 2022/
│   │   ├── 2023/
│   │   ├── 2024/
│   │   └── 2025/
│   └── class-12/
│       ├── 2019/
│       ├── 2022/
│       ├── 2023/
│       ├── 2024/
│       └── 2025/
└── scripts/
    └── generate_papers_json.py
```

## Adding New Question Papers

1. Name PDFs consistently using the format:
   - `TBSE_Class10_2025_Bengali_Even_1301.pdf`
   - `TBSE_Class12_2025_English_Even.pdf`
2. Place PDFs directly inside `pdfs/class-10/<year>/` or `pdfs/class-12/<year>/` (no subject subfolders).
3. Run `python3 scripts/generate_papers_json.py` (or simply push to `main` — the GitHub Actions workflow automatically regenerates `data/papers.json` and deploys to GitHub Pages).
