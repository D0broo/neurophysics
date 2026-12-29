import { PDFDataRangeTransport } from "pdfjs-dist";

// Built in vite.config.ts. The list of files is empty on the development server.
declare const __BOOK_PARTS__: { size: number; limit: number; files: Record<string, [hash: string, length: number]> };
const { size, limit, files } = __BOOK_PARTS__;
export { size as partSize };

// The books that are too big for the host are opened from the repository.
export const original = (url: string) => (files[url]?.[1] > limit ? `https://github.com/D0broo/neurophysics/raw/main/public${url}` : url);

export function bookParts(url: string, fail: () => void) {
  if (!files[url]) return;
  const [hash, length] = files[url];
  const stop = new AbortController();
  const transport = new PDFDataRangeTransport(length, null);
  async function load(begin: number, end: number) {
    const parts = await Promise.all(Array.from({ length: Math.ceil((end - begin) / size) }, (_, i) => fetch(`/assets/books/${hash}/${begin / size + i}`, { signal: stop.signal }).then((r) => r.blob())));
    const data = new Blob(parts);
    // The host answers a missing part with index.html.
    if (data.size !== end - begin) throw new Error("Incomplete book part");
    transport.onDataRange(begin, new Uint8Array(await data.arrayBuffer()));
  }
  transport.requestDataRange = (begin, end) => {
    load(begin, end)
      .catch(async () => {
        await new Promise((done) => setTimeout(done, 1500));
        await load(begin, end);
      })
      .catch(() => stop.signal.aborted || fail());
  };
  transport.abort = () => stop.abort();
  return transport;
}
