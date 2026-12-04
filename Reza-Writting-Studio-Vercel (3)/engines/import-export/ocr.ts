export async function recognizeImage(file: File, language = 'ben+eng+ara') {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker(language);
  try {
    const result = await worker.recognize(file);
    return result.data.text;
  } finally {
    await worker.terminate();
  }
}
