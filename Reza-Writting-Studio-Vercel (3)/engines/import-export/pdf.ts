
type PdfPage = { getTextContent: () => Promise<{ items: Array<{ str?: string }> }>; getViewport: (options: { scale: number }) => { width: number; height: number }; render: (options: { canvasContext: CanvasRenderingContext2D; viewport: never }) => { promise: Promise<void> } };
type PdfDocument = { numPages: number; getPage: (n: number) => Promise<PdfPage> };
async function openPdf(file: File): Promise<PdfDocument> {
  if (file.size > 60 * 1024 * 1024) throw new Error('PDF ফাইল ৬০ MB-এর বেশি।');
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), useSystemFonts: true, isEvalSupported: false });
  return await task.promise as unknown as PdfDocument;
}
export async function extractPdfText(file: File): Promise<string> {
  const pdf = await openPdf(file); const pages: string[] = [];
  if (pdf.numPages > 500) throw new Error('PDF-এ সর্বোচ্চ ৫০০ পৃষ্ঠা সমর্থিত।');
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i); const data = await page.getTextContent();
    const text = data.items.map(item => item.str || '').join(' ').trim();
    pages.push(text ? `পৃষ্ঠা ${i}\n${text}` : `পৃষ্ঠা ${i}\n[এই পৃষ্ঠায় নির্বাচনযোগ্য টেক্সট নেই; OCR ব্যবহার করুন]`);
  }
  return pages.join('\n\n');
}
export async function ocrPdf(file: File, language = 'ben+eng+ara', onProgress?: (page: number, total: number) => void): Promise<string> {
  const pdf = await openPdf(file); if (pdf.numPages > 80) throw new Error('OCR-এর জন্য সর্বোচ্চ ৮০ পৃষ্ঠা সমর্থিত।');
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker(language);
  const output: string[] = [];
  try { for (let i = 1; i <= pdf.numPages; i++) {
    onProgress?.(i, pdf.numPages);
    const page = await pdf.getPage(i); const viewport = page.getViewport({ scale: 1.6 });
    const canvas = document.createElement('canvas'); canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
    const context = canvas.getContext('2d'); if (!context) throw new Error('Canvas unavailable');
    await page.render({ canvasContext: context, viewport: viewport as never }).promise;
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('Page render failed')), 'image/png'));
    const result = await worker.recognize(blob);
    output.push(`পৃষ্ঠা ${i}\n${result.data.text}`); canvas.width = 0; canvas.height = 0;
  } } finally { await worker.terminate(); }
  return output.join('\n\n');
}
