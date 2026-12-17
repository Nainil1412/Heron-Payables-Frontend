/// <reference types="vite/client" />
import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import "./PdfPreview.css";

/** Render one authenticated page at a time without relying on a native PDF plugin. */
export function PdfPreview({ src }: { src: string }) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [document, setDocument] = useState<PDFDocumentProxy | null>(null);
  const [page, setPage] = useState(1);
  const [width, setWidth] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.floor(entry.contentRect.width)),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let disposed = false;
    let task: ReturnType<typeof import("pdfjs-dist").getDocument> | undefined;
    setDocument(null);
    setPage(1);
    setLoading(true);
    setError("");
    void import("pdfjs-dist")
      .then((pdf) => {
        if (disposed) return;
        pdf.GlobalWorkerOptions.workerSrc = workerUrl;
        task = pdf.getDocument({
          url: src,
          withCredentials: true,
          isEvalSupported: false,
        });
        return task.promise.then((loaded) => {
          if (!disposed) setDocument(loaded);
        });
      })
      .catch(() => {
        if (!disposed) {
          setLoading(false);
          setError(
            "The PDF preview could not be loaded. Use Open PDF to view or download the original.",
          );
        }
      });
    return () => {
      disposed = true;
      void task?.destroy().catch(() => {});
    };
  }, [src]);

  useEffect(() => {
    if (!document || !width || !canvas.current) return;
    let disposed = false;
    let rendering: RenderTask | undefined;
    const target = canvas.current;
    setLoading(true);
    setError("");
    void document
      .getPage(page)
      .then(async (pdfPage) => {
        if (disposed) return;
        const natural = pdfPage.getViewport({ scale: 1 });
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        const scale = Math.min(
          (Math.max(width - 24, 1) / natural.width) * ratio,
          8192 / Math.max(natural.width, natural.height),
          Math.sqrt(16_000_000 / (natural.width * natural.height)),
        );
        const viewport = pdfPage.getViewport({ scale });
        target.width = Math.floor(viewport.width);
        target.height = Math.floor(viewport.height);
        rendering = pdfPage.render({ canvas: target, viewport });
        await rendering.promise;
        if (!disposed) setLoading(false);
      })
      .catch((reason: unknown) => {
        if (
          !disposed &&
          !(
            reason instanceof Error &&
            reason.name === "RenderingCancelledException"
          )
        ) {
          setLoading(false);
          setError(
            "This page could not be rendered. Use Open PDF to view the original.",
          );
        }
      });
    return () => {
      disposed = true;
      rendering?.cancel();
    };
  }, [document, page, width]);

  return (
    <div className="pdf-preview" ref={host} aria-label="Original invoice PDF">
      {document && (
        <div className="pdf-preview-toolbar" aria-label="PDF page controls">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((value) => value - 1)}
          >
            Previous page
          </button>
          <span aria-live="polite">
            Page {page} of {document.numPages}
          </span>
          <button
            type="button"
            disabled={page >= document.numPages}
            onClick={() => setPage((value) => value + 1)}
          >
            Next page
          </button>
        </div>
      )}
      {loading && <p role="status">Loading document…</p>}
      {error && <p role="alert">{error}</p>}
      <canvas
        ref={canvas}
        aria-label={`Invoice PDF page ${page}`}
        role="img"
        hidden={!!error}
      />
    </div>
  );
}
