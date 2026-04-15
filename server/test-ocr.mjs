import pdfParse from "pdf-parse";
import { createWorker } from "tesseract.js";
import { createCanvas } from "canvas";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";
import fs from "fs";
import path from "path";

class NodeCanvasFactory {
  create(width, height) {
    const canvas = createCanvas(width, height);
    return { canvas, context: canvas.getContext("2d") };
  }
  reset(canvasAndCtx, width, height) {
    canvasAndCtx.canvas.width = width;
    canvasAndCtx.canvas.height = height;
  }
  destroy(canvasAndCtx) {
    canvasAndCtx.canvas.width = 0;
    canvasAndCtx.canvas.height = 0;
  }
}

const isImagePdf = (text) => !text || text.replace(/\s/g, "").length < 50;

const ocrPdfBuffer = async (buffer) => {
  const uint8 = new Uint8Array(buffer);
  const canvasFactory = new NodeCanvasFactory();
  const loadingTask = pdfjsLib.getDocument({
    data: uint8,
    canvasFactory,
    useWorkerFetch: false,
    isEvalSupported: false,
    useSystemFonts: true,
  });
  const pdf = await loadingTask.promise;
  console.log("  PDF pages:", pdf.numPages);
  const numPages = Math.min(pdf.numPages, 2);

  const worker = await createWorker("eng");
  let fullText = "";

  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    console.log(`  OCR page ${pageNum}...`);
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: 2.0 });
    const canvasAndCtx = canvasFactory.create(viewport.width, viewport.height);
    await page.render({ canvasContext: canvasAndCtx.context, viewport, canvasFactory }).promise;
    const imageBuffer = canvasAndCtx.canvas.toBuffer("image/png");
    const { data: { text } } = await worker.recognize(imageBuffer);
    fullText += text + "\n";
    console.log(`  Page ${pageNum}: ${text.length} chars — "${text.slice(0, 120).replace(/\n/g, ' ')}"`);
    page.cleanup();
  }

  await worker.terminate();
  return fullText.trim();
};

const filePath = process.argv[2];
if (!filePath) { console.error("Usage: node test-ocr.mjs <path-to-pdf>"); process.exit(1); }

const buffer = fs.readFileSync(filePath);
console.log(`\nTesting: ${path.basename(filePath)} (${buffer.length} bytes)`);

let text = "";
try {
  const parsed = await pdfParse(buffer);
  text = parsed.text || "";
  console.log(`pdf-parse: ${text.replace(/\s/g, "").length} non-whitespace chars`);
} catch (e) {
  console.error("pdf-parse error:", e.message);
}

if (isImagePdf(text)) {
  console.log("\n→ IMAGE PDF — running OCR...");
  try {
    const ocrText = await ocrPdfBuffer(buffer);
    console.log(`\nFinal OCR text (${ocrText.length} chars):\n`);
    console.log(ocrText.slice(0, 600));
  } catch (e) {
    console.error("OCR error:", e.message);
    console.error(e.stack);
  }
} else {
  console.log("\n→ Text PDF — no OCR needed");
  console.log(text.slice(0, 400));
}
