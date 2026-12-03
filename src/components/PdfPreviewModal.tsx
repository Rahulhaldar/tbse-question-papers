"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  Download,
  ExternalLink,
  Link2,
  Loader2,
  ZoomIn,
  ZoomOut,
  X,
} from "lucide-react";
import type { PaperRecord } from "@/types/paper";
import { downloadPdfDirect } from "@/lib/pdfDownload";

interface PdfViewport {
  width: number;
  height: number;
}

interface PdfPageProxy {
  getViewport: (opts: { scale: number }) => PdfViewport;
  render: (opts: {
    canvasContext: CanvasRenderingContext2D;
    viewport: PdfViewport;
    transform?: number[] | null;
  }) => { promise: Promise<void> };
}

interface PdfDocumentProxy {
  numPages: number;
  getPage: (pageNumber: number) => Promise<PdfPageProxy>;
  destroy: () => Promise<void> | void;
}

interface PdfJsLib {
  GlobalWorkerOptions: { workerSrc: string };
  getDocument: (src: string) => { promise: Promise<PdfDocumentProxy> };
}

declare global {
  interface Window {
    pdfjsLib?: PdfJsLib;
    __pdfjsLoaderPromise?: Promise<PdfJsLib>;
  }
}

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";

function loadPdfJs(): Promise<PdfJsLib> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Browser required"));
  }
  if (window.pdfjsLib) {
    return Promise.resolve(window.pdfjsLib);
  }
  if (!window.__pdfjsLoaderPromise) {
    window.__pdfjsLoaderPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = `${BASE_PATH}/pdfjs/pdf.min.js`;
      script.async = true;
      script.onload = () => {
        if (window.pdfjsLib) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = `${BASE_PATH}/pdfjs/pdf.worker.min.js`;
          resolve(window.pdfjsLib);
        } else {
          reject(new Error("PDF.js failed to initialize"));
        }
      };
      script.onerror = () => reject(new Error("Failed to load PDF.js script"));
      document.head.appendChild(script);
    });
  }
  return window.__pdfjsLoaderPromise;
}

interface PdfPreviewModalProps {
  paper: PaperRecord | null;
  onClose: () => void;
}

export default function PdfPreviewModal({ paper, onClose }: PdfPreviewModalProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const pdfDocRef = useRef<PdfDocumentProxy | null>(null);
  const renderTokenRef = useRef(0);

  const [numPages, setNumPages] = useState<number>(0);
  const [zoom, setZoom] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [fallbackMode, setFallbackMode] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [downloading, setDownloading] = useState<boolean>(false);

  const renderPages = useCallback(
    async (doc: PdfDocumentProxy, zoomFactor: number) => {
      const container = viewportRef.current;
      if (!container) return;

      const token = ++renderTokenRef.current;
      container.innerHTML = "";

      const availableWidth = Math.max(container.clientWidth - 20, 260);
      const targetWidth = Math.min(availableWidth, 900);
      // Cap DPR at 2.25 for crisp rendering without stressing mid-range Android memory
      const outputScale = Math.min(window.devicePixelRatio || 1, 2.25);

      for (let pageNum = 1; pageNum <= doc.numPages; pageNum++) {
        if (token !== renderTokenRef.current) return;

        const page = await doc.getPage(pageNum);
        if (token !== renderTokenRef.current) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const fitScale = targetWidth / baseViewport.width;
        const viewport = page.getViewport({ scale: fitScale * zoomFactor });

        const sheet = document.createElement("div");
        sheet.className = "flex flex-col items-center gap-1.5";

        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d", { alpha: false });
        if (!ctx) continue;

        canvas.width = Math.floor(viewport.width * outputScale);
        canvas.height = Math.floor(viewport.height * outputScale);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;
        canvas.className =
          "block max-w-none rounded-md border border-slate-200/90 bg-white shadow-sm";

        const label = document.createElement("span");
        label.className = "font-mono text-[11px] text-slate-500";
        label.textContent = `Page ${pageNum} of ${doc.numPages}`;

        sheet.appendChild(canvas);
        sheet.appendChild(label);
        container.appendChild(sheet);

        await page.render({
          canvasContext: ctx,
          viewport,
          transform: outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : null,
        }).promise;
      }
    },
    []
  );

  useEffect(() => {
    if (!paper) return;

    let cancelled = false;
    document.body.style.overflow = "hidden";

    (async () => {
      try {
        const pdfjs = await loadPdfJs();
        if (cancelled) return;

        const doc = await pdfjs.getDocument(paper.pdfUrl).promise;
        if (cancelled) {
          doc.destroy();
          return;
        }
        pdfDocRef.current = doc;
        setNumPages(doc.numPages);
        setLoading(false);
        await renderPages(doc, 1);
      } catch {
        if (!cancelled) {
          setLoading(false);
          setFallbackMode(true);
        }
      }
    })();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      cancelled = true;
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
      if (pdfDocRef.current) {
        pdfDocRef.current.destroy();
        pdfDocRef.current = null;
      }
    };
  }, [paper, onClose, renderPages]);

  const handleZoom = async (nextZoom: number) => {
    const clamped = Math.min(2.25, Math.max(0.75, Number(nextZoom.toFixed(2))));
    setZoom(clamped);
    if (pdfDocRef.current) {
      await renderPages(pdfDocRef.current, clamped);
    }
  };

  const handleCopy = async () => {
    if (!paper) return;
    try {
      await navigator.clipboard.writeText(paper.pdfUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = async () => {
    if (!paper || downloading) return;
    setDownloading(true);
    try {
      await downloadPdfDirect(paper);
    } finally {
      setDownloading(false);
    }
  };

  if (!paper) return null;

  const sessionText =
    paper.examType === "Even"
      ? "Even Exam"
      : paper.examType === "Odd"
        ? "Odd Exam"
        : paper.examDetail || "Other Exam";

  const sessionPillClass =
    paper.examType === "Even"
      ? "bg-[#7C4DFF]/10 text-[#5B21B6]"
      : paper.examType === "Odd"
        ? "bg-amber-500/12 text-amber-800"
        : "bg-slate-200/80 text-slate-700";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-modal-title"
    >
      <div
        className="absolute inset-0 bg-[#14111f]/55 backdrop-blur-[3px]"
        onClick={onClose}
      />

      <div className="animate-modal relative z-10 flex h-[100dvh] w-full flex-col overflow-hidden bg-white md:h-[90vh] md:max-w-5xl md:rounded-3xl md:border md:border-white/70 md:shadow-2xl">
        {/* Top Metadata & Action Bar */}
        <header className="shrink-0 border-b border-slate-200/80 bg-white/95 px-3.5 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] md:px-5 md:py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700">
                  {paper.year}
                </span>
                <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                  {paper.class}
                </span>
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${sessionPillClass}`}>
                  {sessionText}
                </span>
              </div>

              <h2
                id="preview-modal-title"
                className="truncate text-base font-bold tracking-tight text-slate-900 md:text-lg"
              >
                {paper.subject}
                {paper.subjectNote ? ` · ${paper.subjectNote}` : ""}
              </h2>
              <p className="mt-0.5 truncate font-mono text-[11px] text-slate-500">
                {paper.filename} · Code {paper.paperCode || "N/A"} · {paper.fileSizeFormatted}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-[#7C4DFF]/40 hover:text-[#7C4DFF] active:scale-95"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 md:flex md:flex-wrap md:items-center">
            <button
              type="button"
              onClick={handleCopy}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50/80 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98]"
            >
              {copied ? (
                <Check className="h-4 w-4 text-emerald-600" />
              ) : (
                <Link2 className="h-4 w-4" />
              )}
              <span>{copied ? "Copied" : "Copy Link"}</span>
            </button>

            <a
              href={paper.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#7C4DFF]/25 bg-[#F3EEFF] px-3 text-xs font-semibold text-[#5B21B6] transition hover:bg-[#EAE1FF] active:scale-[0.98]"
            >
              <ExternalLink className="h-4 w-4" />
              <span>Open Tab</span>
            </a>

            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#7C4DFF] px-3.5 text-xs font-semibold text-white shadow-sm shadow-[#7C4DFF]/25 transition hover:bg-[#6938EF] active:scale-[0.98] disabled:opacity-70"
            >
              {downloading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              <span>{downloading ? "Saving..." : "Download"}</span>
            </button>
          </div>
        </header>

        {/* Viewer Controls Bar */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200/80 bg-slate-50/90 px-3.5 py-2 md:px-5">
          <span className="font-mono text-xs font-medium text-slate-600">
            {loading
              ? "Loading PDF..."
              : fallbackMode
                ? "Browser Viewer"
                : `${numPages} ${numPages === 1 ? "page" : "pages"}`}
          </span>

          {!fallbackMode && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleZoom(zoom - 0.25)}
                aria-label="Zoom out"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:border-[#7C4DFF]/40 hover:text-[#7C4DFF] active:scale-95"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <span className="min-w-[46px] text-center font-mono text-xs font-medium text-slate-700">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => handleZoom(zoom + 0.25)}
                aria-label="Zoom in"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:border-[#7C4DFF]/40 hover:text-[#7C4DFF] active:scale-95"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleZoom(1)}
                className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:border-[#7C4DFF]/40 hover:text-[#7C4DFF] active:scale-95"
              >
                Fit
              </button>
            </div>
          )}
        </div>

        {/* Canvas Viewport / Skeleton / Fallback */}
        <div className="relative flex-1 overflow-auto bg-[#ece9f5] p-2.5 md:p-5">
          {loading && (
            <div className="mx-auto flex max-w-2xl flex-col gap-4 py-4">
              <div className="skeleton-shimmer h-[420px] w-full rounded-xl" />
              <div className="skeleton-shimmer h-[220px] w-full rounded-xl opacity-75" />
            </div>
          )}

          {fallbackMode ? (
            <iframe
              src={paper.pdfUrl}
              title={`Preview of ${paper.filename}`}
              className="h-full w-full rounded-xl border border-slate-200 bg-white"
            />
          ) : (
            <div
              ref={viewportRef}
              className="flex flex-col items-center gap-3 pb-[env(safe-area-inset-bottom)]"
            />
          )}
        </div>
      </div>
    </div>
  );
}
