"use client";

import * as React from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileWarning,
  Maximize2,
  Minimize2,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CREATOR_NAME, SITE_NAME } from "@/lib/constants";

export interface PdfViewerState {
  open: boolean;
  title: string;
  subtitle?: string;
  previewUrl: string;
  downloadUrl: string;
}

interface PdfViewerModalProps {
  viewer: PdfViewerState | null;
  onClose: () => void;
}

export function PdfViewerModal({ viewer, onClose }: PdfViewerModalProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const pdfDocRef = React.useRef<unknown>(null);

  const [numPages, setNumPages] = React.useState(0);
  const [pageNumber, setPageNumber] = React.useState(1);
  const [scale, setScale] = React.useState(1.15);
  const [loading, setLoading] = React.useState(false);
  const [rendering, setRendering] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = React.useState(false);

  // Close on Escape
  React.useEffect(() => {
    if (!viewer?.open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.fullscreenElement) {
        onClose();
      } else if (e.key === "ArrowRight") {
        setPageNumber((p) => Math.min(numPages || p, p + 1));
      } else if (e.key === "ArrowLeft") {
        setPageNumber((p) => Math.max(1, p - 1));
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [viewer?.open, numPages, onClose]);

  React.useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  // Load PDF document via pdfjs-dist when URL changes
  React.useEffect(() => {
    if (!viewer?.open || !viewer.previewUrl) return;

    let cancelled = false;
    let activeLoadingTask: { destroy?: () => Promise<void> } | null = null;
    setLoading(true);
    setError(null);
    setPageNumber(1);
    setNumPages(0);
    pdfDocRef.current = null;

    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

        const loadingTask = pdfjs.getDocument({
          url: viewer.previewUrl,
          withCredentials: false,
          cMapUrl: "/pdfjs/cmaps/",
          cMapPacked: true,
          standardFontDataUrl: "/pdfjs/standard_fonts/",
        });
        activeLoadingTask = loadingTask;
        const doc = await loadingTask.promise;
        if (cancelled) {
          await doc.destroy();
          return;
        }
        pdfDocRef.current = doc;
        setNumPages(doc.numPages);
        setLoading(false);
      } catch (err) {
        console.error("PDF.js load error:", err);
        if (!cancelled) {
          setError(
            "Unable to render PDF preview in browser. You can still download the PDF below."
          );
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      if (activeLoadingTask?.destroy) {
        activeLoadingTask.destroy().catch(() => {});
      }
      const doc = pdfDocRef.current as { destroy?: () => Promise<void> } | null;
      if (doc?.destroy) {
        doc.destroy().catch(() => {});
      }
    };
  }, [viewer?.open, viewer?.previewUrl]);

  // Render active page on canvas
  React.useEffect(() => {
    const doc = pdfDocRef.current as {
      getPage?: (n: number) => Promise<{
        getViewport: (opts: { scale: number }) => { width: number; height: number };
        render: (opts: {
          canvasContext: CanvasRenderingContext2D;
          viewport: { width: number; height: number };
        }) => { promise: Promise<void>; cancel: () => void };
      }>;
    } | null;

    if (!viewer?.open || !doc?.getPage || !canvasRef.current || loading) return;

    let cancelled = false;
    let activeRenderTask: { cancel: () => void } | null = null;

    setRendering(true);

    (async () => {
      try {
        const page = await doc.getPage!(pageNumber);
        if (cancelled || !canvasRef.current) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const renderTask = page.render({
          canvasContext: ctx,
          viewport,
        });
        activeRenderTask = renderTask;
        await renderTask.promise;
        if (!cancelled) {
          setRendering(false);
        }
      } catch (err) {
        if (!cancelled) {
          console.error("PDF page render error:", err);
          setRendering(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      if (activeRenderTask) {
        try {
          activeRenderTask.cancel();
        } catch {
          // ignore cancellation errors
        }
      }
    };
  }, [viewer?.open, pageNumber, scale, loading, numPages]);

  if (!viewer?.open) return null;

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // ignore unsupported fullscreen environments
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-2 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`PDF Preview: ${viewer.title}`}
    >
      <div
        ref={containerRef}
        className="flex h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#081322]"
      >
        {/* Top Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-[#0B192C] px-4 py-3 text-white dark:border-slate-800">
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-semibold sm:text-base">
              {viewer.title}
            </h3>
            <p className="truncate text-xs text-blue-200/90">
              {viewer.subtitle ? `${viewer.subtitle} • ` : ""}
              {SITE_NAME} — Created by {CREATOR_NAME}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Page Navigation */}
            <div className="flex items-center gap-1 rounded-lg bg-white/10 px-1.5 py-1">
              <button
                type="button"
                onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                disabled={pageNumber <= 1 || loading}
                className="rounded p-1 hover:bg-white/15 disabled:opacity-40 cursor-pointer"
                aria-label="Previous page"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="min-w-[68px] text-center text-xs font-medium">
                {numPages > 0 ? `${pageNumber} / ${numPages}` : "— / —"}
              </span>
              <button
                type="button"
                onClick={() => setPageNumber((p) => Math.min(numPages, p + 1))}
                disabled={pageNumber >= numPages || loading}
                className="rounded p-1 hover:bg-white/15 disabled:opacity-40 cursor-pointer"
                aria-label="Next page"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* Zoom Controls */}
            <div className="flex items-center gap-1 rounded-lg bg-white/10 px-1.5 py-1">
              <button
                type="button"
                onClick={() => setScale((s) => Math.max(0.6, Number((s - 0.15).toFixed(2))))}
                disabled={scale <= 0.6}
                className="rounded p-1 hover:bg-white/15 disabled:opacity-40 cursor-pointer"
                aria-label="Zoom out"
                title="Zoom out"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <span className="min-w-[44px] text-center text-xs font-medium">
                {Math.round(scale * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setScale((s) => Math.min(2.4, Number((s + 0.15).toFixed(2))))}
                disabled={scale >= 2.4}
                className="rounded p-1 hover:bg-white/15 disabled:opacity-40 cursor-pointer"
                aria-label="Zoom in"
                title="Zoom in"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setScale(1.15)}
                className="rounded p-1 hover:bg-white/15 cursor-pointer"
                aria-label="Reset zoom"
                title="Reset zoom"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Fullscreen */}
            <button
              type="button"
              onClick={toggleFullscreen}
              className="rounded-lg bg-white/10 p-2 hover:bg-white/20 cursor-pointer"
              aria-label={isFullscreen ? "Exit fullscreen" : "Full-screen view"}
              title={isFullscreen ? "Exit fullscreen" : "Full-screen view"}
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </button>

            {/* Download */}
            <a
              href={viewer.downloadUrl}
              download
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Download</span>
            </a>

            {/* Close */}
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-medium hover:bg-rose-500/80 transition-colors cursor-pointer"
              aria-label="Close preview"
            >
              <X className="h-4 w-4" />
              <span className="hidden sm:inline">Close</span>
            </button>
          </div>
        </div>

        {/* Canvas Viewport */}
        <div className="relative flex-1 overflow-auto bg-slate-100 p-4 dark:bg-[#050d18]">
          {loading && (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400">
              <div className="h-9 w-9 animate-spin rounded-full border-3 border-blue-600 border-t-transparent" />
              <p className="text-sm font-medium">Loading PDF document...</p>
            </div>
          )}

          {error && (
            <div className="mx-auto my-12 max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-slate-800 dark:bg-[#0c1b30]">
              <FileWarning className="mx-auto mb-3 h-10 w-10 text-amber-500" />
              <h4 className="text-base font-semibold text-slate-900 dark:text-white">
                Preview Unavailable
              </h4>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                {error}
              </p>
              <div className="mt-5 flex justify-center gap-2">
                <Button asChild>
                  <a href={viewer.downloadUrl} download>
                    <Download className="h-4 w-4" />
                    Download PDF
                  </a>
                </Button>
                <Button variant="outline" onClick={onClose}>
                  Close
                </Button>
              </div>
            </div>
          )}

          {!loading && !error && (
            <div className="flex min-h-full justify-center">
              <div className="relative inline-block rounded-lg bg-white shadow-lg ring-1 ring-slate-200 dark:ring-slate-800">
                <canvas ref={canvasRef} className="block rounded-lg" />
                {rendering && (
                  <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-white/50 dark:bg-slate-950/40">
                    <div className="h-6 w-6 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Branding Bar */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-white px-4 py-2 text-xs text-slate-500 dark:border-slate-800 dark:bg-[#0c1b30] dark:text-slate-400">
          <span>
            {SITE_NAME} • Created by {CREATOR_NAME}
          </span>
          <span>Use ← / → keys to navigate pages</span>
        </div>
      </div>
    </div>
  );
}
