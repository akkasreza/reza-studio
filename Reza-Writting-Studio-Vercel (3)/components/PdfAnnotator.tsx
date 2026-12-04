type TextItemLike = {
  str?: string;
  hasEOL?: boolean;
};

type TextMarkedContentLike = {
  type: string;
};

type PdfViewport = {
  width: number;
  height: number;
  scale: number;
};

type PdfPage = {
  getTextContent: () => Promise<{ items: Array<TextItemLike | TextMarkedContentLike> }>;
  getViewport: (options: { scale: number }) => PdfViewport;
  render: (options: {
    canvasContext: CanvasRenderingContext2D;
    viewport: PdfViewport;
  }) => { promise: Promise<void> };
};

type PdfDocument = {
  numPages: number;
  getPage: (pageNumber: number) => Promise<PdfPage>;
  destroy?: () => Promise<void> | void;
};

const MAX_FILE_SIZE_BYTES = 60 * 1024 * 1024;
const MAX_TEXT_PAGES = 500;
const MAX_OCR_PAGES = 80;

let workerSrcConfigured = false;

async function openPdf(file: File): Promise<PdfDocument> {
  if (!file || file.size === 0) {
    throw new Error('PDF ফাইলটি খালি বা বৈধ নয়।');
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('PDF ফাইল ৬০ MB-এর বেশি।');
  }

  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');

  if (!workerSrcConfigured) {
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/legacy/build/pdf.worker.min.mjs',
      import.meta.url
    ).toString();
    workerSrcConfigured = true;
  }

  const buffer = await file.arrayBuffer();
  const task = pdfjs.getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
  });

  return (await task.promise) as unknown as PdfDocument;
}

function formatTextContent(items: Array<TextItemLike | TextMarkedContentLike>): string {
  let output = '';

  for (const item of items) {
    if ('str' in item && typeof item.str === 'string') {
      output += item.str;
      if (item.hasEOL) {
        output += '\n';
      } else if (item.str.length > 0 && !item.str.endsWith(' ')) {
        output += ' ';
      }
    }
  }

  return output
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function extractPdfText(file: File): Promise<string> {
  const pdf = await openPdf(file);

  try {
    if (pdf.numPages > MAX_TEXT_PAGES) {
      throw new Error(`PDF-এ সর্বোচ্চ ${MAX_TEXT_PAGES} পৃষ্ঠা সমর্থিত।`);
    }

    const pages: string[] = [];

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const data = await page.getTextContent();
      const text = formatTextContent(data.items);

      pages.push(
        text
          ? `পৃষ্ঠা ${i}\n${text}`
          : `পৃষ্ঠা ${i}\n[এই পৃষ্ঠায় নির্বাচনযোগ্য টেক্সট নেই; OCR ব্যবহার করুন]`
      );
    }

    return pages.join('\n\n');
  } finally {
    await pdf.destroy?.();
  }
}

export async function ocrPdf(
  file: File,
  language = 'ben+eng+ara',
  onProgress?: (page: number, total: number) => void
): Promise<string> {
  const normalizedLang = language.trim();
  if (!normalizedLang) {
    throw new Error('OCR-এর জন্য কমপক্ষে একটি ভাষা নির্বাচন করতে হবে।');
  }

  const pdf = await openPdf(file);

  if (pdf.numPages > MAX_OCR_PAGES) {
    await pdf.destroy?.();
    throw new Error(`OCR-এর জন্য সর্বোচ্চ ${MAX_OCR_PAGES} পৃষ্ঠা সমর্থিত।`);
  }

  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker(normalizedLang);
  const output: string[] = [];

  try {
    for (let i = 1; i <= pdf.numPages; i++) {
      onProgress?.(i, pdf.numPages);

      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 2.0 });

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.ceil(viewport.width));
      canvas.height = Math.max(1, Math.ceil(viewport.height));

      const context = canvas.getContext('2d');
      if (!context) {
        throw new Error('Canvas তৈরি করা সম্ভব হয়নি।');
      }

      await page.render({
        canvasContext: context,
        viewport,
      }).promise;

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((b) => {
          if (b) resolve(b);
          else reject(new Error(`পৃষ্ঠা ${i} রেন্ডার করতে ব্যর্থ হয়েছে।`));
        }, 'image/png');
      });

      // Canvas মেমোরি দ্রুত খালি করা
      canvas.width = 0;
      canvas.height = 0;

      const result = await worker.recognize(blob);
      const recognizedText = result.data.text.trim();

      output.push(
        recognizedText
          ? `পৃষ্ঠা ${i}\n${recognizedText}`
          : `পৃষ্ঠা ${i}\n[কোনো টেক্সট শনাক্ত করা যায়নি]`
      );
    }

    return output.join('\n\n');
  } finally {
    await worker.terminate();
    await pdf.destroy?.();
  }
}
