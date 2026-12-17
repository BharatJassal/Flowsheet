// Opening and drawing PDFs with pdf.js. Files are read straight from the visitor's disk into
// memory; nothing is uploaded or stored, so a refresh forgets them.
//
// pdf.js is loaded the first time someone opens a PDF, so the sample score never pays for it.

let lib = null;

async function pdfjs() {
  if (!lib) {
    const [mod, worker] = await Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]);
    mod.GlobalWorkerOptions.workerSrc = worker.default;
    lib = mod;
  }
  return lib;
}

export function isPdf(file) {
  return file && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name));
}

export async function openPdf(file) {
  const { getDocument } = await pdfjs();
  const data = new Uint8Array(await file.arrayBuffer());
  const doc = await getDocument({ data, isEvalSupported: false }).promise;
  const first = await doc.getPage(1);
  const vp = first.getViewport({ scale: 1 });
  return {
    id: `pdf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    kind: 'pdf',
    title: file.name.replace(/\.pdf$/i, ''),
    pages: doc.numPages,
    aspect: vp.width / vp.height,
    doc,
  };
}

// Draws one page to fit a box (CSS pixels) and returns an object URL for an <img>.
// Rendered pages are cached per size, and the caller frees them with releasePages.
export async function renderPage(score, page, boxW, boxH) {
  const key = `${page}@${Math.round(boxW)}x${Math.round(boxH)}`;
  score.cache = score.cache || new Map();
  if (score.cache.has(key)) return score.cache.get(key);

  const job = (async () => {
    const p = await score.doc.getPage(page);
    const base = p.getViewport({ scale: 1 });
    const fit = Math.min(boxW / base.width, boxH / base.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const vp = p.getViewport({ scale: fit * dpr });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(vp.width);
    canvas.height = Math.floor(vp.height);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fbfbf6';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await p.render({ canvasContext: ctx, viewport: vp }).promise;
    const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
    return { url: URL.createObjectURL(blob), width: vp.width / dpr, height: vp.height / dpr };
  })();
  score.cache.set(key, job);
  job.catch(() => score.cache.delete(key));
  return job;
}

// Frees rendered pages that were drawn at a size other than `keepSize`.
export function releasePages(score, keepSize) {
  if (!score || !score.cache) return;
  for (const [key, job] of score.cache) {
    if (keepSize && key.endsWith(keepSize)) continue;
    job.then((r) => URL.revokeObjectURL(r.url)).catch(() => {});
    score.cache.delete(key);
  }
}

export function closePdf(score) {
  releasePages(score);
  if (score && score.doc) score.doc.destroy();
}
