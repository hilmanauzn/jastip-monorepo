import { readFileSync } from 'node:fs';

const maxPixels = 16_000_000;
const data = readFileSync(0);
const mime = process.argv[2];

async function decodeImage() {
  const { default: sharp } = await import('sharp');
  sharp.cache(false);
  sharp.concurrency(1);
  const image = sharp(data, { failOn: 'warning', limitInputPixels: maxPixels, animated: true });
  const { width, height, pages = 1, pageHeight } = await image.metadata();
  if (!width || !height || width * (pageHeight ?? height) * pages > maxPixels) throw new Error();
  await image.raw().toBuffer();
}

async function decodePdf() {
  const { getDocument, VerbosityLevel } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  let warned = false;
  console.warn = () => { warned = true; };
  const task = getDocument({
    verbosity: VerbosityLevel.WARNINGS,
    data: new Uint8Array(data), stopAtErrors: true, isEvalSupported: false,
    useWorkerFetch: false, useWasm: false, useSystemFonts: false, disableFontFace: true,
    maxImageSize: maxPixels, canvasMaxAreaInBytes: maxPixels * 4,
  });
  const pdf = await task.promise;
  if (!Number.isSafeInteger(pdf.numPages) || pdf.numPages < 1 || pdf.numPages > 20) throw new Error();
  for (let number = 1; number <= pdf.numPages; number++) {
    const page = await pdf.getPage(number);
    const { width, height } = page.getViewport({ scale: 1 });
    if (!(width > 0 && height > 0 && width * height <= maxPixels)) throw new Error();
    await page.getOperatorList();
    if (warned) throw new Error();
    page.cleanup();
  }
  await task.destroy();
  if (warned) throw new Error();
}

try {
  if (mime === 'application/pdf') await decodePdf();
  else await decodeImage();
  process.exit(0);
} catch {
  process.exit(1);
}
