"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronRight,
  Download,
  ExternalLink,
  Eye,
  FileArchive,
  FileText,
  Filter,
  FolderGit2,
  Home,
  Loader2,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import type { ArchiveZipMeta, ExamSession, PaperRecord } from "@/types/paper";
import { SubjectIcon } from "@/components/SubjectIcon";
import { downloadPdfDirect } from "@/lib/pdfDownload";

const PdfPreviewModal = dynamic(() => import("@/components/PdfPreviewModal"), {
  ssr: false,
});

type ClassFilter = "All" | "Class 10" | "Class 12";
type ExamFilter = "All" | ExamSession;
type SortOption = "year-desc" | "year-asc" | "subject-asc" | "code-asc";

interface PaperArchiveClientProps {
  papers: PaperRecord[];
  archives?: {
    class10?: ArchiveZipMeta;
    class12?: ArchiveZipMeta;
  };
}

const QUICK_CHIPS = ["2025", "1301", "8003", "English", "Mathematics", "Bengali"];

export default function PaperArchiveClient({
  papers,
  archives,
}: PaperArchiveClientProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);
  const archivesRef = useRef<HTMLElement>(null);
  const commandBarRef = useRef<HTMLElement>(null);

  const [classFilter, setClassFilter] = useState<ClassFilter>("All");
  const [examFilter, setExamFilter] = useState<ExamFilter>("All");
  const [yearFilter, setYearFilter] = useState<string>("All");
  const [subjectFilter, setSubjectFilter] = useState<string>("All");
  const [sortBy, setSortBy] = useState<SortOption>("year-desc");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [expandedYears, setExpandedYears] = useState<Record<number, boolean>>({});
  const [showAllYears, setShowAllYears] = useState<boolean>(false);
  const [previewPaper, setPreviewPaper] = useState<PaperRecord | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const c10 = papers.filter((p) => p.class === "Class 10").length;
    const c12 = papers.filter((p) => p.class === "Class 12").length;
    const evenCount = papers.filter((p) => p.examType === "Even").length;
    const oddCount = papers.filter((p) => p.examType === "Odd").length;
    const years = [...new Set(papers.map((p) => p.year))].sort((a, b) => b - a);
    const yearsAsc = [...years].sort((a, b) => a - b);
    const latestYear = years[0] ?? 2025;
    const totalBytes = papers.reduce((acc, p) => acc + (p.fileSize || 0), 0);

    return {
      total: papers.length,
      c10,
      c12,
      evenCount,
      oddCount,
      years,
      yearsAsc,
      latestYear,
      totalMb: (totalBytes / (1024 * 1024)).toFixed(2),
    };
  }, [papers]);

  // Contextual subjects list based on selected class so students see relevant subjects immediately
  const availableSubjects = useMemo(() => {
    const pool =
      classFilter === "All"
        ? papers
        : papers.filter((p) => p.class === classFilter);
    return [...new Set(pool.map((p) => p.subject))].sort((a, b) =>
      a.localeCompare(b)
    );
  }, [papers, classFilter]);

  const effectiveSubjectFilter =
    subjectFilter === "All" || availableSubjects.includes(subjectFilter)
      ? subjectFilter
      : "All";

  const filteredPapers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = papers.filter((paper) => {
      if (classFilter !== "All" && paper.class !== classFilter) return false;
      if (examFilter !== "All" && paper.examType !== examFilter) return false;
      if (yearFilter !== "All" && String(paper.year) !== yearFilter) return false;
      if (
        effectiveSubjectFilter !== "All" &&
        paper.subject !== effectiveSubjectFilter
      ) {
        return false;
      }

      if (q) {
        const haystack = [
          paper.class,
          paper.year,
          paper.subject,
          paper.subjectNote,
          paper.examType,
          paper.examDetail,
          paper.paperCode,
          paper.filename,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "year-asc") {
        return (
          a.year - b.year ||
          a.classNumber - b.classNumber ||
          a.subject.localeCompare(b.subject)
        );
      }
      if (sortBy === "subject-asc") {
        return (
          a.subject.localeCompare(b.subject) ||
          b.year - a.year ||
          a.classNumber - b.classNumber
        );
      }
      if (sortBy === "code-asc") {
        return (
          (a.paperCode || "ZZZ").localeCompare(b.paperCode || "ZZZ") ||
          b.year - a.year
        );
      }
      return (
        b.year - a.year ||
        a.classNumber - b.classNumber ||
        a.subject.localeCompare(b.subject) ||
        (a.paperCode || "").localeCompare(b.paperCode || "")
      );
    });
  }, [
    papers,
    classFilter,
    examFilter,
    yearFilter,
    effectiveSubjectFilter,
    sortBy,
    searchQuery,
  ]);

  const isFiltering =
    examFilter !== "All" ||
    yearFilter !== "All" ||
    effectiveSubjectFilter !== "All" ||
    searchQuery.trim() !== "";

  const hasActiveFilters = classFilter !== "All" || isFiltering;

  const useYearGrouping =
    (sortBy === "year-desc" || sortBy === "year-asc") && yearFilter === "All";

  const groupedByYear = useMemo(() => {
    if (!useYearGrouping) return [];
    const map = new Map<number, PaperRecord[]>();
    for (const p of filteredPapers) {
      const group = map.get(p.year);
      if (group) group.push(p);
      else map.set(p.year, [p]);
    }
    return Array.from(map.entries());
  }, [filteredPapers, useYearGrouping]);

  const isYearExpanded = useCallback(
    (year: number) => {
      if (isFiltering || showAllYears) return true;
      if (year in expandedYears) return expandedYears[year];
      return year === stats.latestYear;
    },
    [isFiltering, showAllYears, expandedYears, stats.latestYear]
  );

  const toggleYear = useCallback(
    (year: number) => {
      setExpandedYears((prev) => {
        const current =
          year in prev ? prev[year] : year === stats.latestYear;
        return { ...prev, [year]: !current };
      });
    },
    [stats.latestYear]
  );

  const resetFilters = useCallback(() => {
    setClassFilter("All");
    setExamFilter("All");
    setYearFilter("All");
    setSubjectFilter("All");
    setSortBy("year-desc");
    setSearchQuery("");
  }, []);

  const selectClass = useCallback((nextClass: ClassFilter) => {
    setClassFilter(nextClass);
    commandBarRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const scrollToArchives = useCallback(() => {
    archivesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const handleDownload = useCallback(
    async (paper: PaperRecord) => {
      if (downloadingId) return;
      setDownloadingId(paper.id);
      try {
        await downloadPdfDirect(paper);
      } finally {
        setDownloadingId(null);
      }
    },
    [downloadingId]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        !previewPaper &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(
          document.activeElement?.tagName || ""
        )
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [previewPaper]);

  const sessionPillMeta = (paper: PaperRecord) => {
    if (paper.examType === "Even") {
      return {
        label: "Even",
        dot: "bg-[#7C4DFF]",
        pill: "bg-[#7C4DFF]/10 text-[#5B21B6]",
      };
    }
    if (paper.examType === "Odd") {
      return {
        label: "Odd",
        dot: "bg-amber-600",
        pill: "bg-amber-500/12 text-amber-800",
      };
    }
    return {
      label: paper.examDetail || "Other",
      dot: "bg-slate-500",
      pill: "bg-slate-200/80 text-slate-700",
    };
  };

  const renderPaperRow = (paper: PaperRecord) => {
    const session = sessionPillMeta(paper);
    const isDownloading = downloadingId === paper.id;

    return (
      <article
        key={paper.id}
        className="flex items-center justify-between gap-2.5 rounded-2xl border border-slate-200/90 bg-white px-3 py-2.5 shadow-[0_1px_2px_rgba(20,16,40,0.03)] transition hover:border-[#7C4DFF]/40 sm:px-4 sm:py-3"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F3EEFF] text-[#7C4DFF]">
            <SubjectIcon subject={paper.subject} className="h-4.5 w-4.5" />
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="truncate text-[14px] font-bold text-slate-900 sm:text-[15px]">
                {paper.subject}
              </h3>
              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${session.pill}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${session.dot}`} />
                {session.label}
              </span>
            </div>

            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
              <span className="font-semibold text-slate-700">{paper.class}</span>
              <span>&middot;</span>
              <span className="font-mono tabular-nums">{paper.year}</span>
              <span>&middot;</span>
              <span className="font-mono tabular-nums">
                {paper.paperCode ? `Code ${paper.paperCode}` : "Board"}
              </span>
              <span className="hidden sm:inline">&middot;</span>
              <span className="hidden font-mono tabular-nums sm:inline">
                {paper.fileSizeFormatted}
              </span>
              {paper.subjectNote && (
                <>
                  <span className="hidden md:inline">&middot;</span>
                  <span className="hidden truncate text-slate-500 md:inline">
                    {paper.subjectNote}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPreviewPaper(paper)}
            aria-label={`Preview ${paper.subject} ${paper.year}`}
            className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#F3EEFF] px-3 text-xs font-semibold text-[#5B21B6] transition hover:bg-[#E7DDFF] active:scale-95"
          >
            <Eye className="h-4 w-4" />
            <span className="hidden sm:inline">Preview</span>
          </button>

          <a
            href={paper.pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open ${paper.filename} in new tab`}
            title="Open in browser"
            className="hidden h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-[#7C4DFF]/40 hover:text-[#7C4DFF] active:scale-95 sm:flex"
          >
            <ExternalLink className="h-4 w-4" />
          </a>

          <button
            type="button"
            onClick={() => handleDownload(paper)}
            disabled={isDownloading}
            aria-label={`Download ${paper.filename}`}
            title={`Download (${paper.fileSizeFormatted})`}
            className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#7C4DFF] text-white shadow-xs shadow-[#7C4DFF]/25 transition hover:bg-[#6938EF] active:scale-95 disabled:opacity-70 sm:w-auto sm:gap-1.5 sm:px-3.5"
          >
            {isDownloading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            <span className="hidden text-xs font-semibold sm:inline">
              {isDownloading ? "Saving" : "PDF"}
            </span>
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="flex min-h-screen flex-col pb-24 md:pb-0">
      {/* Slim Sticky App Header (52px) */}
      <header className="glass-bar sticky top-0 z-30 border-b border-slate-200/80">
        <div className="mx-auto flex h-13 max-w-5xl items-center justify-between gap-2 px-3.5 sm:px-6">
          <a
            href="#top"
            className="flex min-h-[44px] items-center gap-2 text-slate-900"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#7C4DFF] text-white shadow-xs shadow-[#7C4DFF]/30">
              <BookOpen className="h-4 w-4" strokeWidth={2} />
            </span>
            <span className="text-sm font-extrabold tracking-tight sm:text-base">
              TBSE Question Papers
            </span>
          </a>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={scrollToArchives}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#7C4DFF]/25 bg-[#F3EEFF] px-3 text-xs font-semibold text-[#5B21B6] transition hover:bg-[#E8DFFF] active:scale-95"
            >
              <FileArchive className="h-3.5 w-3.5" />
              <span>Full ZIP</span>
            </button>

            <span className="hidden items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 tabular-nums sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-[#7C4DFF]" />
              {stats.total} PDFs
            </span>
          </div>
        </div>
      </header>

      <main id="top" className="mx-auto w-full max-w-5xl flex-1 px-3.5 pt-3.5 sm:px-6 sm:pt-5">
        {/* Top Archive Summary Ledger Card + Full Class ZIP Bundles */}
        <section
          id="archives"
          ref={archivesRef}
          aria-label="Archive summary and full ZIP downloads"
          className="mb-3.5 grid grid-cols-1 gap-2.5 lg:grid-cols-12"
        >
          <aside className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs lg:col-span-7">
            <div className="flex items-end justify-between border-b border-slate-200/80 bg-slate-50/80 px-4 py-2.5">
              <div>
                <span className="block text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                  Total Papers
                </span>
                <strong className="mt-0.5 block text-2xl font-extrabold leading-none text-[#7C4DFF] tabular-nums">
                  {stats.total}
                </strong>
              </div>
              <div className="text-right">
                <span className="block text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                  Archive Size
                </span>
                <strong className="mt-0.5 block font-mono text-sm font-semibold text-slate-900 tabular-nums">
                  {stats.totalMb} MB
                </strong>
              </div>
            </div>

            <div className="divide-y divide-slate-200/80">
              <button
                type="button"
                onClick={() => selectClass("Class 10")}
                className="flex min-h-[50px] w-full items-center justify-between gap-3 px-4 py-2 text-left transition hover:bg-slate-50"
              >
                <span className="flex items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F3EEFF] text-[#7C4DFF]">
                    <FileText className="h-4 w-4" />
                  </span>
                  <span>
                    <strong className="block text-sm font-semibold text-slate-900">
                      Class 10
                    </strong>
                    <span className="block text-xs text-slate-500">
                      Madhyamik Examination
                    </span>
                  </span>
                </span>
                <span className="flex items-center gap-2 text-slate-400">
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-medium text-slate-800">
                    {stats.c10} papers
                  </span>
                  <ChevronRight className="h-4 w-4" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => selectClass("Class 12")}
                className="flex min-h-[50px] w-full items-center justify-between gap-3 px-4 py-2 text-left transition hover:bg-slate-50"
              >
                <span className="flex items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F3EEFF] text-[#7C4DFF]">
                    <BookOpen className="h-4 w-4" />
                  </span>
                  <span>
                    <strong className="block text-sm font-semibold text-slate-900">
                      Class 12
                    </strong>
                    <span className="block text-xs text-slate-500">
                      Higher Secondary (+2)
                    </span>
                  </span>
                </span>
                <span className="flex items-center gap-2 text-slate-400">
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-medium text-slate-800">
                    {stats.c12} papers
                  </span>
                  <ChevronRight className="h-4 w-4" />
                </span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 bg-slate-50/50 px-4 py-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                <span>
                  Years:{" "}
                  <strong className="font-semibold text-slate-700">
                    {stats.yearsAsc.join(", ")}
                  </strong>
                </span>
              </span>
              <span className="tabular-nums">
                {stats.evenCount} Even &middot; {stats.oddCount} Odd
              </span>
            </div>
          </aside>

          {/* Separate Class 10 & Class 12 Full ZIP Downloads */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
            {archives?.class10 && (
              <a
                href={archives.class10.rawZipUrl}
                download={archives.class10.filename}
                className="flex min-h-[58px] items-center justify-between gap-3 rounded-2xl border border-[#7C4DFF]/25 bg-white px-3.5 py-2.5 shadow-xs transition hover:border-[#7C4DFF]/50 hover:bg-[#F3EEFF]/50 active:scale-[0.99]"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#7C4DFF] text-white">
                    <FileArchive className="h-4.5 w-4.5" />
                  </span>
                  <span className="min-w-0">
                    <strong className="block truncate text-xs font-bold text-slate-900 sm:text-sm">
                      Download Class 10 Full ZIP
                    </strong>
                    <span className="block font-mono text-[11px] text-slate-500">
                      All years ({archives.class10.paperCount} PDFs) &middot;{" "}
                      {archives.class10.fileSizeFormatted}
                    </span>
                  </span>
                </span>
                <Download className="h-4.5 w-4.5 shrink-0 text-[#7C4DFF]" />
              </a>
            )}

            {archives?.class12 && (
              <a
                href={archives.class12.rawZipUrl}
                download={archives.class12.filename}
                className="flex min-h-[58px] items-center justify-between gap-3 rounded-2xl border border-[#7C4DFF]/25 bg-white px-3.5 py-2.5 shadow-xs transition hover:border-[#7C4DFF]/50 hover:bg-[#F3EEFF]/50 active:scale-[0.99]"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#7C4DFF] text-white">
                    <FileArchive className="h-4.5 w-4.5" />
                  </span>
                  <span className="min-w-0">
                    <strong className="block truncate text-xs font-bold text-slate-900 sm:text-sm">
                      Download Class 12 Full ZIP
                    </strong>
                    <span className="block font-mono text-[11px] text-slate-500">
                      All years ({archives.class12.paperCount} PDFs) &middot;{" "}
                      {archives.class12.fileSizeFormatted}
                    </span>
                  </span>
                </span>
                <Download className="h-4.5 w-4.5 shrink-0 text-[#7C4DFF]" />
              </a>
            )}
          </div>
        </section>

        {/* Compact Student Command Bar */}
        <section
          ref={commandBarRef}
          aria-label="Class selection and search"
          className="scroll-mt-16 rounded-2xl border border-slate-200/90 bg-white p-3 shadow-xs sm:rounded-3xl sm:p-4"
        >
          {/* 1-Tap Class Switcher right at the top */}
          <div
            role="tablist"
            aria-label="Class selector"
            className="grid grid-cols-3 gap-1 rounded-xl bg-[#f3f1f9] p-1"
          >
            {(
              [
                { value: "All", label: `All (${stats.total})` },
                { value: "Class 10", label: `Class 10 (${stats.c10})` },
                { value: "Class 12", label: `Class 12 (${stats.c12})` },
              ] as const
            ).map((tab) => {
              const active = classFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setClassFilter(tab.value)}
                  className={`min-h-[44px] rounded-lg px-2 text-xs font-bold transition sm:text-sm ${
                    active
                      ? "bg-[#7C4DFF] text-white shadow-xs shadow-[#7C4DFF]/25"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Search Input */}
          <div className="mt-2.5">
            <label htmlFor="paper-search" className="sr-only">
              Search question papers
            </label>
            <div className="group relative flex min-h-[46px] items-center rounded-xl border border-slate-200 bg-[#faf9fd] transition focus-within:border-[#7C4DFF] focus-within:bg-white focus-within:ring-3 focus-within:ring-[#7C4DFF]/12">
              <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400 group-focus-within:text-[#7C4DFF]" />
              <input
                ref={searchInputRef}
                id="paper-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search subject, year, code (1301, 8003)..."
                className="h-11 w-full bg-transparent pl-10 pr-11 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="absolute right-1 flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 active:scale-95"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : (
                <kbd className="pointer-events-none absolute right-3 hidden rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[11px] text-slate-400 md:inline-block">
                  /
                </kbd>
              )}
            </div>
          </div>

          {/* Quick Subject Chips for Active Class (1-Tap Filter) */}
          <div className="no-scrollbar mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setSubjectFilter("All")}
              className={`min-h-[38px] shrink-0 rounded-full border px-3 text-xs font-semibold transition active:scale-95 ${
                effectiveSubjectFilter === "All"
                  ? "border-[#7C4DFF]/40 bg-[#F3EEFF] text-[#5B21B6]"
                  : "border-slate-200 bg-white text-slate-600"
              }`}
            >
              All Subjects
            </button>
            {availableSubjects.map((sub) => {
              const active = effectiveSubjectFilter === sub;
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setSubjectFilter(active ? "All" : sub)}
                  className={`min-h-[38px] shrink-0 rounded-full border px-3 text-xs font-semibold transition active:scale-95 ${
                    active
                      ? "border-[#7C4DFF]/40 bg-[#F3EEFF] text-[#5B21B6]"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                  }`}
                >
                  {sub}
                </button>
              );
            })}
          </div>

          {/* Compact Filter Row: Session + Year + Sort */}
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
            <div
              role="group"
              aria-label="Examination type filter"
              className="no-scrollbar flex items-center gap-1 overflow-x-auto"
            >
              {(
                [
                  { value: "All", label: "All", dot: "" },
                  { value: "Even", label: "Even", dot: "bg-[#7C4DFF]" },
                  { value: "Odd", label: "Odd", dot: "bg-amber-600" },
                  { value: "Other", label: "Other", dot: "bg-slate-500" },
                ] as const
              ).map((item) => {
                const active = examFilter === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setExamFilter(item.value)}
                    className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition active:scale-95 ${
                      active
                        ? "border-[#7C4DFF]/40 bg-[#F3EEFF] text-[#5B21B6]"
                        : "border-slate-200 bg-white text-slate-600"
                    }`}
                  >
                    {item.dot && (
                      <span className={`h-1.5 w-1.5 rounded-full ${item.dot}`} />
                    )}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5">
              <select
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
                aria-label="Filter by Year"
                className="h-[38px] rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 focus:border-[#7C4DFF] focus:outline-none"
              >
                <option value="All">All Years</option>
                {stats.years.map((y) => (
                  <option key={y} value={String(y)}>
                    {y}
                  </option>
                ))}
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort papers"
                className="h-[38px] rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 focus:border-[#7C4DFF] focus:outline-none"
              >
                <option value="year-desc">Newest</option>
                <option value="year-asc">Oldest</option>
                <option value="subject-asc">A–Z</option>
                <option value="code-asc">Code</option>
              </select>
            </div>
          </div>

          {/* Tiny Quick Code Strip (only shown on desktop or quick access) */}
          <div className="mt-2 hidden items-center gap-1.5 text-[11px] text-slate-400 sm:flex">
            <span>Quick search:</span>
            {QUICK_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setSearchQuery(chip)}
                className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-600 hover:bg-[#F3EEFF] hover:text-[#5B21B6]"
              >
                {chip}
              </button>
            ))}
          </div>
        </section>

        {/* Results Bar */}
        <div className="mt-3.5 flex items-center justify-between gap-2 px-0.5">
          <p className="text-xs font-semibold text-slate-600 tabular-nums sm:text-sm">
            Showing <span className="text-slate-900">{filteredPapers.length}</span> of{" "}
            {stats.total} papers
          </p>

          <div className="flex items-center gap-2">
            {useYearGrouping && !isFiltering && groupedByYear.length > 1 && (
              <button
                type="button"
                onClick={() => setShowAllYears((prev) => !prev)}
                className="min-h-[36px] rounded-lg px-2.5 text-xs font-semibold text-[#7C4DFF] hover:bg-[#F3EEFF]"
              >
                {showAllYears ? "Collapse older" : "Expand all years"}
              </button>
            )}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:border-[#7C4DFF]/40 hover:text-[#7C4DFF]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Papers List — Year-Grouped Compact Rows (Zero Excessive Scroll) */}
        <section aria-label="Question papers list" className="mt-2.5 space-y-3">
          {filteredPapers.length === 0 ? (
            <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center">
              <span className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-xl bg-[#F3EEFF] text-[#7C4DFF]">
                <Filter className="h-5 w-5" />
              </span>
              <h2 className="text-sm font-bold text-slate-900">
                No matching question papers
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Try clearing your search or resetting the active filters.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3.5 min-h-[44px] rounded-xl bg-[#7C4DFF] px-5 text-xs font-semibold text-white shadow-xs"
              >
                Show All Papers
              </button>
            </div>
          ) : useYearGrouping ? (
            groupedByYear.map(([year, groupPapers]) => {
              const expanded = isYearExpanded(year);
              return (
                <div key={year} className="space-y-2">
                  <button
                    type="button"
                    onClick={() => toggleYear(year)}
                    aria-expanded={expanded}
                    className="flex min-h-[46px] w-full items-center justify-between rounded-xl border border-slate-200/90 bg-white/90 px-3.5 py-2 text-left transition hover:border-[#7C4DFF]/35 active:scale-[0.995]"
                  >
                    <span className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-[#7C4DFF]" />
                      <strong className="text-sm font-extrabold text-slate-900 tabular-nums">
                        {year} Examination
                      </strong>
                      {year === stats.latestYear && (
                        <span className="rounded-full bg-[#F3EEFF] px-2 py-0.5 text-[10px] font-bold text-[#5B21B6]">
                          Latest
                        </span>
                      )}
                    </span>

                    <span className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-[11px] text-slate-700">
                        {groupPapers.length}{" "}
                        {groupPapers.length === 1 ? "paper" : "papers"}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform duration-150 ${
                          expanded ? "rotate-180 text-[#7C4DFF]" : ""
                        }`}
                      />
                    </span>
                  </button>

                  {expanded && (
                    <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
                      {groupPapers.map(renderPaperRow)}
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
              {filteredPapers.map(renderPaperRow)}
            </div>
          )}
        </section>
      </main>

      {/* Clean Minimal Owner Footer */}
      <footer className="border-t border-slate-200/80 bg-white px-4 py-5 sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-2.5 text-xs text-slate-500 sm:flex-row sm:items-center">
          <div>
            <p className="font-semibold text-slate-800">
              Made by Rahul Haldar &middot; TBSE Question Papers
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Free educational library for Class 10 &amp; Class 12 students ({stats.yearsAsc[0]}–{stats.latestYear}). Original unmodified board PDFs.
            </p>
          </div>
          <a
            href="https://github.com/Rahulhaldar/tbse-question-papers"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 font-semibold text-slate-600 hover:text-[#7C4DFF]"
          >
            <FolderGit2 className="h-4 w-4" />
            <span>GitHub Repository</span>
          </a>
        </div>
      </footer>

      {/* Mobile One-Handed Bottom Navigation Dock */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-3 bottom-3 z-40 md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="glass-dock grid grid-cols-4 gap-1 rounded-2xl p-1.5">
          <button
            type="button"
            onClick={() => selectClass("All")}
            className={`flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold transition active:scale-95 ${
              classFilter === "All"
                ? "bg-[#F3EEFF] text-[#5B21B6]"
                : "text-slate-600"
            }`}
          >
            <Home className="h-4 w-4" />
            <span>All</span>
          </button>

          <button
            type="button"
            onClick={() => selectClass("Class 10")}
            className={`flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold transition active:scale-95 ${
              classFilter === "Class 10"
                ? "bg-[#F3EEFF] text-[#5B21B6]"
                : "text-slate-600"
            }`}
          >
            <FileText className="h-4 w-4" />
            <span>Class 10</span>
          </button>

          <button
            type="button"
            onClick={() => selectClass("Class 12")}
            className={`flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold transition active:scale-95 ${
              classFilter === "Class 12"
                ? "bg-[#F3EEFF] text-[#5B21B6]"
                : "text-slate-600"
            }`}
          >
            <BookOpen className="h-4 w-4" />
            <span>Class 12</span>
          </button>

          <button
            type="button"
            onClick={scrollToArchives}
            className="flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold text-slate-600 transition active:scale-95 active:bg-[#F3EEFF] active:text-[#5B21B6]"
          >
            <FileArchive className="h-4 w-4" />
            <span>Full ZIP</span>
          </button>
        </div>
      </nav>

      {/* Lazy-Loaded Mobile-Native PDF Preview Modal */}
      {previewPaper && (
        <PdfPreviewModal
          key={previewPaper.id}
          paper={previewPaper}
          onClose={() => setPreviewPaper(null)}
        />
      )}
    </div>
  );
}
