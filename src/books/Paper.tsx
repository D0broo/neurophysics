import { useEffect, useRef, useState } from "react";
import { getDocument, GlobalWorkerOptions, TextLayer, type PDFDocumentProxy, type RenderTask } from "pdfjs-dist";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { calm } from "../prefs";
import { bookParts, partSize } from "./parts";

GlobalWorkerOptions.workerSrc = worker;

// The old sheet turns over like a page and shows the new one under it.
function turn(leaf: HTMLElement, sheet: Element, back: boolean) {
  leaf.replaceChildren(sheet);
  leaf.dataset.back = String(back);
  sheet.animate([{ transform: "perspective(2400px) rotateY(0)" }, { transform: `perspective(2400px) rotateY(${back ? 95 : -95}deg)` }], { duration: 520, easing: "cubic-bezier(0.5, 0, 0.6, 1)" }).onfinish = () => sheet.remove();
}

// A page of the book.
export default function Paper({ url, page, zoom }: { url: string; page: number; zoom: number }) {
  const frame = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const leaf = useRef<HTMLDivElement>(null);
  const [doc, setDoc] = useState<PDFDocumentProxy>();
  const [width, setWidth] = useState(0);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(frame.current!);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    let live = true;
    // Only the parts of the file that a page needs are read, not the whole book.
    const request = getDocument({ url, range: bookParts(url, () => live && setState("failed")), rangeChunkSize: partSize, useSystemFonts: true, disableAutoFetch: true, disableStream: true });
    request.promise.then(
      (pdf) => live && setDoc(pdf),
      () => live && setState("failed"),
    );
    return () => {
      live = false;
      void request.destroy();
    };
  }, [url]);
  useEffect(() => {
    frame.current!.scrollTop = 0;
  }, [page]);
  useEffect(() => {
    if (!doc || !width) return;
    let live = true;
    let paint: RenderTask | undefined;
    let layer: TextLayer | undefined;
    const root = paper.current!;
    setState("loading");
    async function draw(pdf: PDFDocumentProxy) {
      const sheet = await pdf.getPage(page);
      if (!live) return;
      const wide = Math.min(width, 810) * zoom;
      const viewport = sheet.getViewport({ scale: wide / sheet.getViewport({ scale: 1 }).width });
      const density = Math.min(Math.max(devicePixelRatio, 1.6), 2.5, Math.sqrt(6e6 / (wide * viewport.height)));
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width * density);
      canvas.height = Math.ceil(viewport.height * density);
      paint = sheet.render({ canvas, viewport, transform: [density, 0, 0, density, 0, 0] });
      await paint.promise;
      if (!live) return;
      root.style.width = `${wide}px`;
      root.style.height = `${viewport.height}px`;
      root.style.setProperty("--total-scale-factor", String(viewport.scale));
      const old = root.querySelector("canvas");
      const from = Number(root.dataset.page);
      root.replaceChildren(canvas);
      root.dataset.page = String(page);
      if (old && from !== page && !calm()) turn(leaf.current!, old, page < from);
      setState("ready");
      const text = document.createElement("div");
      text.className = "text";
      layer = new TextLayer({ textContentSource: sheet.streamTextContent(), container: text, viewport });
      await layer.render();
      if (!live) return;
      root.append(text);
      // The next page is prepared, so that it turns over at once.
      if (page < pdf.numPages) await (await pdf.getPage(page + 1)).getOperatorList();
    }
    draw(doc).catch(() => live && !root.querySelector("canvas") && setState("failed"));
    return () => {
      live = false;
      paint?.cancel();
      layer?.cancel();
    };
  }, [doc, width, page, zoom]);

  return (
    <div ref={frame} className="frame" tabIndex={0} role="region" aria-label="Страница книги" aria-busy={state === "loading"}>
      <div className="sheet" hidden={state === "failed"}>
        <div ref={paper} className="paper" />
        <div ref={leaf} className="leaf" aria-hidden />
      </div>
      {state === "loading" && (
        <div className="wait" role="status">
          <span aria-hidden>
            <i />
            <i />
            <i />
          </span>
          Загрузка · {page}
        </div>
      )}
      {state === "failed" && <p role="alert">Не удалось показать страницу. Открой оригинал PDF по ссылке вверху.</p>}
    </div>
  );
}
