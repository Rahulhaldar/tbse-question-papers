#!/usr/bin/env python3
"""Scan pdfs/class-10 and pdfs/class-12 directories and generate data/papers.json."""

from __future__ import annotations

import json
import os
import re
import zipfile
from datetime import datetime, timezone
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
PDFS_DIR = ROOT_DIR / "pdfs"
DOWNLOADS_DIR = ROOT_DIR / "downloads"
OUTPUT_FILE = ROOT_DIR / "data" / "papers.json"

SUBJECT_NOTES = {
    "1310": "Economics & Geography",
    "1311": "History & Democratic Politics",
    "1305": "Basic Course",
    "1306": "Standard Course",
    "1308": "Science (Biology)",
    "1309": "Science (Physics & Chemistry)",
    "1315": "Vocational Final Examination",
    "003 (Set B)": "Test Examination (Set B)",
}


def format_size(size_bytes: int) -> str:
    """Format byte size into a human-readable string."""
    if size_bytes < 1024:
        return f"{size_bytes} B"
    if size_bytes < 1024 * 1024:
        return f"{size_bytes / 1024:.1f} KB"
    return f"{size_bytes / (1024 * 1024):.2f} MB"


def clean_subject_name(raw_subject: str) -> str:
    """Normalize subject words from filename tokens."""
    text = raw_subject.replace("_", " ").strip()
    text = re.sub(r"\bAnd\b", "and", text, flags=re.IGNORECASE)
    text = re.sub(r"\bIT ITES\b", "IT-ITES", text, flags=re.IGNORECASE)
    return text


def parse_pdf_metadata(pdf_path: Path, class_folder: str, year_folder: str) -> dict:
    """Extract paper metadata from directory structure and standardized filename."""
    filename = pdf_path.name
    stem = pdf_path.stem
    size_bytes = pdf_path.stat().st_size
    rel_path = pdf_path.relative_to(ROOT_DIR).as_posix()

    class_num = 10 if class_folder == "class-10" else 12
    class_label = f"Class {class_num}"

    year = int(year_folder) if year_folder.isdigit() else year_folder

    # Default fallbacks without guessing missing values
    exam_type = "Other"
    exam_detail = ""
    paper_code = ""
    subject = stem

    # Pattern 1: TBSE_Class10_2019_Bengali_Test_Exam_003_Set_B
    if "_Test_Exam_" in stem:
        prefix, rest = stem.split("_Test_Exam_", 1)
        m = re.match(rf"^TBSE_Class(?:10|12)_{year_folder}_(.+)$", prefix)
        if m:
            subject = clean_subject_name(m.group(1))
        exam_type = "Other"
        exam_detail = "Test Examination"
        # e.g., 003_Set_B -> 003 (Set B)
        set_match = re.match(r"^(\d+)_Set_([A-Za-z0-9]+)$", rest)
        if set_match:
            paper_code = f"{set_match.group(1)} (Set {set_match.group(2)})"
        else:
            paper_code = rest.replace("_", " ")
    # Pattern 2: TBSE_Class10_2024_IT_ITES_Vocational_Final_1315
    elif "_Final_" in stem:
        prefix, rest = stem.split("_Final_", 1)
        m = re.match(rf"^TBSE_Class(?:10|12)_{year_folder}_(.+)$", prefix)
        if m:
            subject = clean_subject_name(m.group(1))
        exam_type = "Other"
        exam_detail = "Final Examination"
        paper_code = rest.replace("_", " ")
    else:
        # Standard Pattern: TBSE_Class{10|12}_{YEAR}_{Subject}_{Even|Odd}[_{Code}]
        m = re.match(
            rf"^TBSE_Class(?:10|12)_{re.escape(str(year_folder))}_(.+?)_(Even|Odd|Other)(?:_([A-Za-z0-9-]+))?$",
            stem,
        )
        if m:
            subject = clean_subject_name(m.group(1))
            exam_type = m.group(2)
            paper_code = m.group(3) or ""
            exam_detail = f"{exam_type} Examination" if exam_type in {"Even", "Odd"} else "Other Examination"
        else:
            # Pattern 3: TBSE_Class{10|12}_{YEAR}_{Subject}_{Code} (no Even/Odd label, e.g. Vocational Final)
            m_other = re.match(
                rf"^TBSE_Class(?:10|12)_{re.escape(str(year_folder))}_(.+?)_(\d{{3,4}})$",
                stem,
            )
            if m_other:
                subject = clean_subject_name(m_other.group(1))
                paper_code = m_other.group(2)
                exam_type = "Other"
                exam_detail = "Final Examination"
            else:
                parts = stem.split("_")
                if len(parts) >= 4 and parts[0] == "TBSE":
                    subject = clean_subject_name("_".join(parts[3:]))

    note = SUBJECT_NOTES.get(paper_code, "")
    mtime_iso = datetime.fromtimestamp(pdf_path.stat().st_mtime, tz=timezone.utc).strftime("%Y-%m-%d")

    return {
        "id": stem,
        "class": class_label,
        "classNumber": class_num,
        "year": year,
        "subject": subject,
        "subjectNote": note,
        "examType": exam_type,
        "examDetail": exam_detail,
        "paperCode": paper_code,
        "filename": filename,
        "pdfPath": rel_path,
        "fileSize": size_bytes,
        "fileSizeFormatted": format_size(size_bytes),
        "modifiedDate": mtime_iso,
    }


def build_class_zip(papers: list[dict], class_num: int, zip_name: str) -> dict | None:
    """Create a deterministic ZIP bundle containing all years of PDFs for a given class."""
    class_papers = sorted(
        [p for p in papers if p["classNumber"] == class_num],
        key=lambda item: (str(item["year"]), item["filename"]),
    )
    if not class_papers:
        return None

    DOWNLOADS_DIR.mkdir(parents=True, exist_ok=True)
    zip_path = DOWNLOADS_DIR / zip_name
    tmp_path = DOWNLOADS_DIR / f".{zip_name}.tmp"

    with zipfile.ZipFile(tmp_path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        for paper in class_papers:
            src_pdf = ROOT_DIR / paper["pdfPath"]
            arc_name = f"TBSE_Class{class_num}_All_Years/{paper['year']}/{paper['filename']}"
            info = zipfile.ZipInfo(filename=arc_name, date_time=(2026, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            zf.writestr(info, src_pdf.read_bytes())

    tmp_path.replace(zip_path)
    zip_size = zip_path.stat().st_size
    years = sorted({p["year"] for p in class_papers})
    return {
        "class": f"Class {class_num}",
        "classNumber": class_num,
        "filename": zip_name,
        "zipPath": f"downloads/{zip_name}",
        "paperCount": len(class_papers),
        "years": years,
        "fileSize": zip_size,
        "fileSizeFormatted": format_size(zip_size),
    }


def build_database() -> dict:
    """Walk pdfs/ and build the papers database dictionary."""
    papers: list[dict] = []

    for class_folder in ("class-10", "class-12"):
        class_dir = PDFS_DIR / class_folder
        if not class_dir.exists():
            continue
        year_dirs = sorted(
            [d for d in class_dir.iterdir() if d.is_dir()],
            key=lambda p: (0, int(p.name)) if p.name.isdigit() else (1, p.name),
        )
        for year_dir in year_dirs:
            for pdf_file in sorted(year_dir.iterdir(), key=lambda p: p.name.lower()):
                if pdf_file.is_file() and pdf_file.suffix.lower() == ".pdf":
                    papers.append(parse_pdf_metadata(pdf_file, class_folder, year_dir.name))

    # Sort newest year first, then Class 10 -> Class 12, then subject, then exam type, then paper code
    papers.sort(
        key=lambda item: (
            -int(item["year"]) if isinstance(item["year"], int) else 0,
            item["classNumber"],
            item["subject"].lower(),
            item["examType"],
            item["paperCode"],
        )
    )

    archives = {}
    c10_zip = build_class_zip(papers, 10, "TBSE_Class10_All_Years.zip")
    c12_zip = build_class_zip(papers, 12, "TBSE_Class12_All_Years.zip")
    if c10_zip:
        archives["class10"] = c10_zip
    if c12_zip:
        archives["class12"] = c12_zip

    return {
        "title": "TBSE Question Papers",
        "generatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "totalPapers": len(papers),
        "archives": archives,
        "papers": papers,
    }


def main() -> None:
    db = build_database()
    OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_FILE.write_text(json.dumps(db, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Generated {OUTPUT_FILE} with {db['totalPapers']} papers.")


if __name__ == "__main__":
    main()
