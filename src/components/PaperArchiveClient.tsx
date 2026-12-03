"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Calendar,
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
  Sparkles,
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

const QUICK_SEARCH_CHIPS = ["2025", "1301", "English", "Mathematics", "History"];

export default function PaperArchiveClient({
  papers,
  archives,
}: PaperArchiveClientProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);
  const librarySectionRef = useRef<HTMLElement>(null);

  const [classFilter, setClassFilter] = useState<ClassFilter>("All");
  const [examFilter, setExamFilter] = useState<ExamFilter>("All");
  const [yearFilter, setYearFilter] = useState<string>("All");
  const [subjectFilter, setSubjectFilter] = useState<string>("All");
  const [sortBy, setSortBy] = useState<SortOption>("year-desc");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [previewPaper, setPreviewPaper] = useState<PaperRecord | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  // Derived stats (100% real counts from static JSON)
  const stats = useMemo(() => {
    const c10 = papers.filter((p) => p.class === "Class 10").length;
    const c12 = papers.filter((p) => p.class === "Class 12").length;
    const evenCount = papers.filter((p) => p.examType === "Even").length;
    const oddCount = papers.filter((p) => p.examType === "Odd").length;
    const years = [...new Set(papers.map((p) => p.year))].sort((a, b) => b - a);
    const yearsAsc = [...years].sort((a, b) => a - b);
    const subjects = [...new Set(papers.map((p) => p.subject))].sort((a, b) =>
      a.localeCompare(b)
    );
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
      subjects,
      latestYear,
      totalMb: (totalBytes / (1024 * 1024)).toFixed(2),
    };
  }, [papers]);

  const latestPapers = useMemo(() => {
    return papers
      .filter((p) => p.year === stats.latestYear)
      .sort(
        (a, b) =>
          a.classNumber - b.classNumber ||
          a.subject.localeCompare(b.subject) ||
          a.examType.localeCompare(b.examType)
      )
      .slice(0, 6);
  }, [papers, stats.latestYear]);

  const filteredPapers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = papers.filter((paper) => {
      if (classFilter !== "All" && paper.class !== classFilter) return false;
      if (examFilter !== "All" && paper.examType !== examFilter) return false;
      if (yearFilter !== "All" && String(paper.year) !== yearFilter) return false;
      if (subjectFilter !== "All" && paper.subject !== subjectFilter) return false;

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
        return a.year - b.year || a.subject.localeCompare(b.subject);
      }
      if (sortBy === "subject-asc") {
        return a.subject.localeCompare(b.subject) || b.year - a.year;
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
  }, [papers, classFilter, examFilter, yearFilter, subjectFilter, sortBy, searchQuery]);

  const hasActiveFilters =
    classFilter !== "All" ||
    examFilter !== "All" ||
    yearFilter !== "All" ||
    subjectFilter !== "All" ||
    searchQuery.trim() !== "";

  const resetFilters = useCallback(() => {
    setClassFilter("All");
    setExamFilter("All");
    setYearFilter("All");
    setSubjectFilter("All");
    setSortBy("year-desc");
    setSearchQuery("");
  }, []);

  const jumpToClass = useCallback((nextClass: ClassFilter) => {
    setClassFilter(nextClass);
    librarySectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const focusSearch = useCallback(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => searchInputRef.current?.focus(), 220);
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

  // Desktop "/" shortcut to focus search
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

  return (
    <div className="flex min-h-screen flex-col pb-24 md:pb-0">
      {/* Compact Sticky Liquid Glass Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-[#f7f6fb]/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <a
            href="#top"
            className="flex min-h-[44px] items-center gap-2.5 text-slate-900"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#7C4DFF] text-white shadow-sm shadow-[#7C4DFF]/30">
              <BookOpen className="h-4 w-4" strokeWidth={2} />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-sm font-bold tracking-tight">
                TBSE Question Papers
              </span>
              <span className="text-[11px] font-medium text-slate-500">
                Class 10 &amp; 12 Archive
              </span>
            </span>
          </a>

          <nav
            aria-label="Desktop navigation"
            className="hidden items-center gap-6 md:flex"
          >
            <a
              href="#latest"
              className="text-sm font-medium text-slate-600 transition hover:text-[#7C4DFF]"
            >
              Latest {stats.latestYear}
            </a>
            <button
              type="button"
              onClick={() => jumpToClass("Class 10")}
              className="text-sm font-medium text-slate-600 transition hover:text-[#7C4DFF]"
            >
              Class 10
            </button>
            <button
              type="button"
              onClick={() => jumpToClass("Class 12")}
              className="text-sm font-medium text-slate-600 transition hover:text-[#7C4DFF]"
            >
              Class 12
            </button>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/90 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs">
            <span className="h-1.5 w-1.5 rounded-full bg-[#7C4DFF]" />
            <span className="whitespace-nowrap tabular-nums">
              {stats.total} Papers
            </span>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Mobile-First Hero & Search Workbench */}
        <section className="px-4 pb-5 pt-5 sm:px-6 md:pb-8 md:pt-9">
          <div className="mx-auto max-w-6xl">
            <div className="liquid-glass rounded-3xl p-4 sm:p-6 md:p-8">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex-1">
                  <div className="mb-2.5 inline-flex items-center gap-1.5 rounded-full bg-[#F3EEFF] px-3 py-1 text-[11px] font-semibold tracking-wide text-[#5B21B6]">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Tripura Board (TBSE) · Free Archive</span>
                  </div>

                  <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl md:text-4xl">
                    Previous Year Question Papers
                  </h1>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
                    Browse verified Class 10 and Class 12 board papers by year,
                    subject code, and Odd/Even session. Preview directly on your
                    phone, download single PDFs, or grab the complete class ZIP.
                  </p>

                  {/* Animated Search Bar */}
                  <div className="mt-5">
                    <label htmlFor="paper-search" className="sr-only">
                      Search question papers
                    </label>
                    <div className="group relative flex min-h-[48px] items-center rounded-2xl border border-slate-200/90 bg-white shadow-xs transition duration-200 focus-within:border-[#7C4DFF] focus-within:ring-4 focus-within:ring-[#7C4DFF]/12">
                      <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400 transition-colors group-focus-within:text-[#7C4DFF]" />
                      <input
                        ref={searchInputRef}
                        id="paper-search"
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search subject, year, paper code (1301, 8003), or filename..."
                        className="h-12 w-full bg-transparent pl-10 pr-12 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none sm:text-[15px]"
                      />
                      {searchQuery ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery("");
                            searchInputRef.current?.focus();
                          }}
                          aria-label="Clear search"
                          className="absolute right-1.5 flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 active:scale-95"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      ) : (
                        <kbd className="pointer-events-none absolute right-3 hidden rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-400 md:inline-block">
                          /
                        </kbd>
                      )}
                    </div>

                    {/* Quick Search Chips */}
                    <div className="no-scrollbar mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5">
                      <span className="shrink-0 text-[11px] font-semibold text-slate-400">
                        Quick:
                      </span>
                      {QUICK_SEARCH_CHIPS.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => setSearchQuery(chip)}
                          className={`min-h-[44px] shrink-0 rounded-full border px-3.5 text-xs font-medium transition active:scale-95 ${
                            searchQuery.toLowerCase() === chip.toLowerCase()
                              ? "border-[#7C4DFF]/40 bg-[#F3EEFF] text-[#5B21B6]"
                              : "border-slate-200/80 bg-white/80 text-slate-600 hover:border-[#7C4DFF]/30 hover:text-[#7C4DFF]"
                          }`}
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Archive Summary Ledger Card + Full Class ZIP Downloads */}
                <div className="w-full lg:w-[400px] lg:shrink-0">
                  <aside
                    aria-label="Archive overview"
                    className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs"
                  >
                    <div className="flex items-end justify-between border-b border-slate-200/80 bg-slate-50/80 px-4 py-3.5">
                      <div>
                        <span className="block text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                          Total Papers
                        </span>
                        <strong className="mt-0.5 block text-3xl font-extrabold leading-none tracking-tight text-[#7C4DFF] tabular-nums">
                          {stats.total}
                        </strong>
                      </div>
                      <div className="text-right">
                        <span className="block text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                          Archive Size
                        </span>
                        <strong className="mt-1 block font-mono text-sm font-semibold text-slate-900 tabular-nums">
                          {stats.totalMb} MB
                        </strong>
                      </div>
                    </div>

                    <div className="divide-y divide-slate-200/80">
                      <button
                        type="button"
                        onClick={() => jumpToClass("Class 10")}
                        className="flex min-h-[58px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition hover:bg-slate-50/90 active:bg-slate-100/70"
                      >
                        <span className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F3EEFF] text-[#7C4DFF]">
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
                        onClick={() => jumpToClass("Class 12")}
                        className="flex min-h-[58px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition hover:bg-slate-50/90 active:bg-slate-100/70"
                      >
                        <span className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F3EEFF] text-[#7C4DFF]">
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

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 bg-slate-50/50 px-4 py-2.5 text-xs text-slate-500">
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

                  {/* Full Class ZIP Downloads (All Years) */}
                  {(archives?.class10 || archives?.class12) && (
                    <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {archives?.class10 && (
                        <a
                          href={archives.class10.rawZipUrl}
                          download={archives.class10.filename}
                          className="flex min-h-[48px] items-center justify-between gap-2 rounded-2xl border border-[#7C4DFF]/25 bg-white/95 px-3.5 py-2 text-left shadow-xs transition hover:border-[#7C4DFF]/50 hover:bg-[#F3EEFF]/60 active:scale-[0.99]"
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#7C4DFF] text-white">
                              <FileArchive className="h-4 w-4" />
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate text-xs font-bold text-slate-900">
                                Class 10 Full ZIP
                              </span>
                              <span className="block font-mono text-[11px] text-slate-500">
                                All years · {archives.class10.fileSizeFormatted}
                              </span>
                            </span>
                          </span>
                          <Download className="h-4 w-4 shrink-0 text-[#7C4DFF]" />
                        </a>
                      )}

                      {archives?.class12 && (
                        <a
                          href={archives.class12.rawZipUrl}
                          download={archives.class12.filename}
                          className="flex min-h-[48px] items-center justify-between gap-2 rounded-2xl border border-[#7C4DFF]/25 bg-white/95 px-3.5 py-2 text-left shadow-xs transition hover:border-[#7C4DFF]/50 hover:bg-[#F3EEFF]/60 active:scale-[0.99]"
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#7C4DFF] text-white">
                              <FileArchive className="h-4 w-4" />
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate text-xs font-bold text-slate-900">
                                Class 12 Full ZIP
                              </span>
                              <span className="block font-mono text-[11px] text-slate-500">
                                All years · {archives.class12.fileSizeFormatted}
                              </span>
                            </span>
                          </span>
                          <Download className="h-4 w-4 shrink-0 text-[#7C4DFF]" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Recently Added Papers (Mobile Snap Strip / Desktop Grid) */}
        <section id="latest" className="px-4 py-3 sm:px-6 md:py-5">
          <div className="mx-auto max-w-6xl">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-[#7C4DFF]" />
                <h2 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                  Latest {stats.latestYear} Papers
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setYearFilter(String(stats.latestYear));
                  librarySectionRef.current?.scrollIntoView({
                    behavior: "smooth",
                    block: "start",
                  });
                }}
                className="min-h-[36px] text-xs font-semibold text-[#7C4DFF] hover:underline"
              >
                View all {stats.latestYear}
              </button>
            </div>

            <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 lg:grid-cols-6">
              {latestPapers.map((paper) => {
                const session = sessionPillMeta(paper);
                return (
                  <article
                    key={`latest-${paper.id}`}
                    className="liquid-glass flex w-[74vw] max-w-[260px] shrink-0 snap-start flex-col justify-between gap-3 rounded-2xl p-3.5 transition duration-200 hover:-translate-y-0.5 hover:border-[#7C4DFF]/35 md:w-auto md:max-w-none"
                  >
                    <div>
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                          {paper.class}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${session.pill}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${session.dot}`} />
                          {session.label}
                        </span>
                      </div>

                      <h3 className="line-clamp-1 text-sm font-bold text-slate-900">
                        {paper.subject}
                      </h3>
                      <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                        Code {paper.paperCode || "N/A"} · {paper.fileSizeFormatted}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setPreviewPaper(paper)}
                        className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#F3EEFF] px-2.5 text-xs font-semibold text-[#5B21B6] transition hover:bg-[#E8DFFF] active:scale-[0.98]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Preview</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownload(paper)}
                        aria-label={`Download ${paper.filename}`}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#7C4DFF] text-white shadow-xs transition hover:bg-[#6938EF] active:scale-95"
                      >
                        {downloadingId === paper.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Download className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Main Library & Mobile-First Filters */}
        <section
          id="library"
          ref={librarySectionRef}
          className="px-4 pb-10 pt-4 sm:px-6 md:pb-14 md:pt-6"
        >
          <div className="mx-auto max-w-6xl">
            {/* Class Segmented Tabs + Result Count */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div
                role="tablist"
                aria-label="Class selector"
                className="grid grid-cols-3 rounded-2xl border border-slate-200/90 bg-white/90 p-1 shadow-xs sm:inline-flex"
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
                      className={`min-h-[44px] rounded-xl px-3.5 text-xs font-semibold transition sm:text-sm ${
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

              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-medium text-slate-600 sm:text-sm tabular-nums">
                  Showing <strong className="text-slate-900">{filteredPapers.length}</strong> of{" "}
                  {stats.total} papers
                </p>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-[#7C4DFF]/40 hover:text-[#7C4DFF] active:scale-95"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </div>

            {/* Session Chips + Year / Subject / Sort Controls */}
            <div className="mt-3 flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
              <div
                role="group"
                aria-label="Examination type filter"
                className="no-scrollbar -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 pb-0.5 lg:mx-0 lg:px-0"
              >
                {(
                  [
                    { value: "All", label: "All Sessions", dot: "" },
                    { value: "Even", label: "Even Exam", dot: "bg-[#7C4DFF]" },
                    { value: "Odd", label: "Odd Exam", dot: "bg-amber-600" },
                    { value: "Other", label: "Other Exam", dot: "bg-slate-500" },
                  ] as const
                ).map((item) => {
                  const active = examFilter === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setExamFilter(item.value)}
                      className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full border px-3.5 text-xs font-semibold transition active:scale-95 ${
                        active
                          ? "border-[#7C4DFF]/40 bg-[#F3EEFF] text-[#5B21B6]"
                          : "border-slate-200/90 bg-white text-slate-600 hover:border-slate-300"
                      }`}
                    >
                      {item.dot && (
                        <span className={`h-2 w-2 rounded-full ${item.dot}`} />
                      )}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:flex lg:items-center">
                <label className="flex min-h-[44px] items-center justify-between gap-2 rounded-xl border border-slate-200/90 bg-white px-3 text-xs">
                  <span className="font-semibold text-slate-400">Year</span>
                  <select
                    value={yearFilter}
                    onChange={(e) => setYearFilter(e.target.value)}
                    aria-label="Filter by Year"
                    className="bg-transparent font-semibold text-slate-800 focus:outline-none"
                  >
                    <option value="All">All Years</option>
                    {stats.years.map((y) => (
                      <option key={y} value={String(y)}>
                        {y}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex min-h-[44px] items-center justify-between gap-2 rounded-xl border border-slate-200/90 bg-white px-3 text-xs">
                  <span className="font-semibold text-slate-400">Sort</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    aria-label="Sort papers"
                    className="bg-transparent font-semibold text-slate-800 focus:outline-none"
                  >
                    <option value="year-desc">Newest</option>
                    <option value="year-asc">Oldest</option>
                    <option value="subject-asc">A–Z</option>
                    <option value="code-asc">Code</option>
                  </select>
                </label>

                <label className="col-span-2 flex min-h-[44px] items-center justify-between gap-2 rounded-xl border border-slate-200/90 bg-white px-3 text-xs sm:col-span-1">
                  <span className="font-semibold text-slate-400">Subject</span>
                  <select
                    value={subjectFilter}
                    onChange={(e) => setSubjectFilter(e.target.value)}
                    aria-label="Filter by Subject"
                    className="max-w-[170px] truncate bg-transparent text-right font-semibold text-slate-800 focus:outline-none"
                  >
                    <option value="All">All Subjects</option>
                    {stats.subjects.map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            {/* Paper Cards Grid */}
            {filteredPapers.length === 0 ? (
              <div className="liquid-glass mt-6 flex flex-col items-center rounded-3xl px-5 py-12 text-center">
                <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F3EEFF] text-[#7C4DFF]">
                  <Filter className="h-5 w-5" />
                </span>
                <h3 className="text-base font-bold text-slate-900">
                  No matching question papers
                </h3>
                <p className="mt-1 max-w-md text-sm text-slate-500">
                  Clear your search query or reset the active year, subject, and
                  session filters to view all {stats.total} papers.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 min-h-[44px] rounded-xl bg-[#7C4DFF] px-5 text-sm font-semibold text-white shadow-sm shadow-[#7C4DFF]/25 transition hover:bg-[#6938EF] active:scale-95"
                >
                  Show All Papers
                </button>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                {filteredPapers.map((paper, idx) => {
                  const session = sessionPillMeta(paper);
                  const isDownloading = downloadingId === paper.id;

                  return (
                    <article
                      key={paper.id}
                      style={{
                        animationDelay: idx < 9 ? `${idx * 24}ms` : "0ms",
                      }}
                      className="animate-enter liquid-glass flex flex-col justify-between gap-3.5 rounded-2xl p-4 transition duration-200 hover:-translate-y-0.5 hover:border-[#7C4DFF]/35 hover:shadow-md hover:shadow-[#7C4DFF]/6"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F3EEFF] text-[#7C4DFF]">
                              <SubjectIcon
                                subject={paper.subject}
                                className="h-4.5 w-4.5"
                              />
                            </span>
                            <div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-xs font-bold text-slate-900 tabular-nums">
                                  {paper.year}
                                </span>
                                <span className="text-slate-300">&middot;</span>
                                <span className="text-xs font-semibold text-slate-600">
                                  {paper.class}
                                </span>
                              </div>
                              <p className="font-mono text-[11px] text-slate-500">
                                Code {paper.paperCode || "N/A"} · {paper.fileSizeFormatted}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${session.pill}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${session.dot}`} />
                            {session.label}
                          </span>
                        </div>

                        <h3 className="mt-3 text-[15px] font-bold leading-snug text-slate-900">
                          {paper.subject}
                        </h3>
                        {paper.subjectNote && (
                          <p className="mt-0.5 text-xs font-medium text-slate-500">
                            {paper.subjectNote}
                          </p>
                        )}
                        <p
                          title={paper.filename}
                          className="mt-2.5 truncate rounded-lg bg-slate-100/80 px-2.5 py-1.5 font-mono text-[11px] text-slate-500"
                        >
                          {paper.filename}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => setPreviewPaper(paper)}
                          className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#F3EEFF] px-3 text-xs font-semibold text-[#5B21B6] transition hover:bg-[#E7DDFF] active:scale-[0.98]"
                        >
                          <Eye className="h-4 w-4" />
                          <span>Preview</span>
                        </button>

                        <a
                          href={paper.pdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open ${paper.filename} in browser`}
                          title="Open in browser"
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-600 transition hover:border-[#7C4DFF]/40 hover:text-[#7C4DFF] active:scale-95"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>

                        <button
                          type="button"
                          onClick={() => handleDownload(paper)}
                          disabled={isDownloading}
                          className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#7C4DFF] px-3.5 text-xs font-semibold text-white shadow-xs shadow-[#7C4DFF]/25 transition hover:bg-[#6938EF] active:scale-[0.98] disabled:opacity-70"
                        >
                          {isDownloading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Download className="h-4 w-4" />
                          )}
                          <span>{isDownloading ? "Saving" : "PDF"}</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-slate-200/80 bg-white/80 px-4 py-6 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 text-xs text-slate-500 sm:flex-row sm:items-center">
          <div>
            <strong className="font-semibold text-slate-800">
              TBSE Question Papers
            </strong>{" "}
            &middot; {stats.total} verified PDFs ({stats.totalMb} MB) served from
            GitHub
          </div>
          <a
            href="https://github.com/Rahulhaldar/tbse-question-papers"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[36px] items-center gap-1.5 font-semibold text-slate-600 hover:text-[#7C4DFF]"
          >
            <FolderGit2 className="h-4 w-4" />
            <span>PDF Storage Repository</span>
          </a>
        </div>
      </footer>

      {/* Mobile One-Handed Bottom Navigation Dock */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-3 bottom-3 z-40 md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="liquid-dock grid grid-cols-4 gap-1 rounded-2xl p-1.5">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold text-slate-600 transition active:scale-95 active:bg-[#F3EEFF] active:text-[#5B21B6]"
          >
            <Home className="h-4 w-4" />
            <span>Home</span>
          </button>

          <button
            type="button"
            onClick={() => jumpToClass("Class 10")}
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
            onClick={() => jumpToClass("Class 12")}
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
            onClick={focusSearch}
            className="flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold text-slate-600 transition active:scale-95 active:bg-[#F3EEFF] active:text-[#5B21B6]"
          >
            <Search className="h-4 w-4" />
            <span>Search</span>
          </button>
        </div>
      </nav>

      {/* Lazy-loaded Mobile-Native PDF Preview Modal */}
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
