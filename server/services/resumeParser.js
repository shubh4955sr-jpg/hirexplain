import pdfParse from "pdf-parse";
import { createWorker } from "tesseract.js";
import { createCanvas, Image } from "canvas";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";
import {
  detectSections,
  detectSkillDepth,
  extractLinks,
  extractMetrics,
} from "../utils/resumeSignals.js";

// Check if a PDF is image-based (no extractable text)
const isImagePdf = (text) => !text || text.replace(/\s/g, "").length < 50;

// Canvas factory required by pdfjs to work with node-canvas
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

// OCR an image-based PDF using pdfjs + canvas + tesseract
const ocrPdfBuffer = async (buffer) => {
  let worker = null;
  try {
    const uint8 = new Uint8Array(buffer);
    const canvasFactory = new NodeCanvasFactory();
    const loadingTask = pdfjsLib.getDocument({
      data: uint8,
      canvasFactory,
      useWorkerFetch: false,
      isEvalSupported: false,
      useSystemFonts: true,
    });

    // Timeout the whole OCR operation after 60 seconds
    const pdf = await Promise.race([
      loadingTask.promise,
      new Promise((_, reject) => setTimeout(() => reject(new Error("PDF load timeout")), 60000)),
    ]);

    const numPages = Math.min(pdf.numPages, 3);
    worker = await createWorker("eng");
    let fullText = "";

    for (let pageNum = 1; pageNum <= numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const viewport = page.getViewport({ scale: 2.0 });
      const canvasAndCtx = canvasFactory.create(viewport.width, viewport.height);

      await page.render({
        canvasContext: canvasAndCtx.context,
        viewport,
        canvasFactory,
      }).promise;

      const imageBuffer = canvasAndCtx.canvas.toBuffer("image/png");
      const { data: { text } } = await worker.recognize(imageBuffer);
      fullText += text + "\n";
      page.cleanup();
      canvasFactory.destroy(canvasAndCtx);
    }

    return fullText.trim();
  } catch (err) {
    console.error("OCR failed:", err.message);
    return "";
  } finally {
    // Always terminate worker to prevent memory leaks
    if (worker) {
      try { await worker.terminate(); } catch { /* ignore */ }
    }
  }
};

const EMAIL_REGEX = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

const SKILL_LIBRARY = [
  // Web / Frontend
  "javascript", "typescript", "react", "react.js", "vue", "vue.js", "angular", "svelte",
  "next.js", "nuxt", "html", "css", "tailwind", "bootstrap", "sass", "scss",
  "redux", "zustand", "webpack", "vite", "jquery", "javascript",
  // Backend
  "node.js", "node", "express", "express.js", "fastapi", "django", "flask", "spring boot",
  "rest", "rest api", "graphql", "websocket", "microservice", "microservices",
  // Databases
  "mongodb", "mongoose", "sql", "mysql", "postgresql", "postgres", "sqlite",
  "redis", "firebase", "supabase", "dynamodb", "oracle",
  // Languages
  "python", "java", "c++", "c#", "go", "golang", "rust", "php", "ruby", "kotlin", "swift",
  // Cloud / DevOps
  "aws", "azure", "gcp", "google cloud", "docker", "kubernetes", "ci/cd", "github actions",
  "jenkins", "terraform", "linux", "nginx", "vercel", "netlify",
  // Testing
  "testing", "jest", "cypress", "mocha", "unit testing", "integration testing",
  // Tools
  "git", "github", "jira", "confluence", "figma", "postman",
  // Soft / Business skills
  "communication", "leadership", "teamwork", "problem solving", "analytical",
  "stakeholder management", "project management", "agile", "scrum", "kanban", "process improvement",
  "presentation", "customer success", "client management",
  // Data
  "data analysis", "machine learning", "deep learning", "nlp", "data science",
  "tableau", "power bi", "excel", "reporting",
  // Sales / Marketing
  "salesforce", "lead generation", "negotiation", "crm", "account management", "revenue growth",
  "seo", "sem", "campaign management", "google analytics", "content strategy", "meta ads",
  "branding", "email marketing", "copywriting", "social media",
  // Finance
  "financial modeling", "budgeting", "forecasting", "accounting", "audit", "tally",
  // HR
  "recruitment", "talent acquisition", "onboarding", "hr operations", "policy compliance",
  "employee engagement", "payroll",
  // Design
  "wireframing", "user research", "prototyping", "ui/ux", "adobe xd", "sketch",
  // Operations
  "operations", "supply chain", "logistics", "vendor management", "procurement",
  "analysis",
];


export const extractResumeText = async (file) => {
  if (!file) return "";

  const mimeType = file.mimetype || "";
  try {
    if (mimeType.includes("pdf")) {
      const parsed = await pdfParse(file.buffer);
      const text = parsed.text || "";

      // If pdf-parse got no text, it's an image-based PDF — run OCR
      if (isImagePdf(text)) {
        console.log(`[OCR] Image-based PDF detected for "${file.originalname}", running OCR...`);
        const ocrText = await ocrPdfBuffer(file.buffer);
        console.log(`[OCR] Extracted ${ocrText.length} chars from "${file.originalname}"`);
        return ocrText;
      }

      return text;
    }
    return file.buffer.toString("utf-8");
  } catch (err) {
    console.error(`Failed to extract text from file (${mimeType}):`, err.message);
    // If pdf-parse itself threw, still try OCR as fallback
    if (mimeType.includes("pdf")) {
      try {
        return await ocrPdfBuffer(file.buffer);
      } catch {
        return "";
      }
    }
    return "";
  }
};

const guessName = (text) => {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return lines[0]?.slice(0, 80) || "Unknown Candidate";
};

const inferMode = (text, selectedMode) => {
  if (selectedMode && selectedMode !== "auto") return selectedMode;
  return /\bexperience\b|\bworked\b|\binternship\b|\bengineer\b/gi.test(text)
    ? "experienced"
    : "fresher";
};

const extractProjectEntries = (projectText = "") => {
  const normalizedLines = projectText
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const grouped = [];
  let current = null;

  for (const line of normalizedLines) {
    const looksLikeHeading =
      line.length < 90 &&
      !line.startsWith("-") &&
      !line.startsWith("•") &&
      !/^\d/.test(line) &&
      /[A-Za-z]/.test(line);

    if (!current || looksLikeHeading) {
      if (current) grouped.push(current);
      current = { name: line.replace(/[:|-]+$/, ""), details: [] };
    } else {
      current.details.push(line.replace(/^[-•]\s*/, ""));
    }
  }

  if (current) grouped.push(current);

  return grouped
    .map((item) => ({
      name: item.name || "Project",
      description: [item.name, ...item.details].join(". ").slice(0, 1200),
    }))
    .slice(0, 6);
};

export const parseResume = async ({ file, textInput = "", selectedMode }) => {
  const extractedText = textInput || (await extractResumeText(file));
  const text = extractedText.replace(/\r/g, " ").replace(/\t/g, " ");
  const lowerText = text.toLowerCase();
  const email = text.match(EMAIL_REGEX)?.[0] || "unknown@example.com";
  const detectedMode = inferMode(lowerText, selectedMode);
  const skillMatches = SKILL_LIBRARY.filter((skill) =>
    lowerText.includes(skill.toLowerCase())
  );
  const metricMatches = extractMetrics(text);
  const links = extractLinks(text);
  const sections = detectSections(text);
  const projectEntries = extractProjectEntries(sections.projects);
  const skillDepth = detectSkillDepth(text);

  return {
    name: guessName(text),
    email,
    text,
    mode: detectedMode,
    detectedMode,
    modeSource: selectedMode === "auto" ? "auto" : "manual",
    sections,
    skills: skillMatches,
    metrics: metricMatches,
    links,
    projectEntries,
    skillDepth,
  };
};
