import jsPDF from "jspdf";
import { APP_FULL_TITLE, APP_NAME, APP_ORGANIZATION } from "./brandConfig";

const MARGIN_LEFT = 14;
const MARGIN_RIGHT = 14;
const HEADER_BOTTOM_Y = 42;
const FOOTER_TOP_OFFSET = 38;
const LINE_HEIGHT = 6.5;
const CONTENT_WIDTH = 182;

type BrandAssets = {
  logo: string;
  stamp: string;
  signature: string;
};

let brandCache: BrandAssets | null = null;

async function svgUrlToPngDataUrl(url: string, width: number, height: number): Promise<string> {
  const response = await fetch(url);
  const svgText = await response.text();
  const blob = new Blob([svgText], { type: "image/svg+xml;charset=utf-8" });
  const objectUrl = URL.createObjectURL(blob);

  try {
    const image = new Image();
    image.decoding = "async";
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error(`Failed to load brand asset: ${url}`));
      image.src = objectUrl;
    });

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas not supported.");
    ctx.drawImage(image, 0, 0, width, height);
    return canvas.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function loadBrandAssets(): Promise<BrandAssets> {
  if (brandCache) return brandCache;
  const base = `${import.meta.env.BASE_URL}brand`;
  const [logo, stamp, signature] = await Promise.all([
    svgUrlToPngDataUrl(`${base}/logo.svg`, 120, 120),
    svgUrlToPngDataUrl(`${base}/stamp.svg`, 200, 200),
    svgUrlToPngDataUrl(`${base}/signature.svg`, 280, 80),
  ]);
  brandCache = { logo, stamp, signature };
  return brandCache;
}

function getRequesterName(): string {
  if (typeof window === "undefined") return "Authorized Officer";
  try {
    const saved = window.localStorage.getItem("powergrid-auth-user");
    if (!saved) return "Authorized Officer";
    const user = JSON.parse(saved) as { name?: string; email?: string };
    return user.name?.trim() || user.email?.trim() || "Authorized Officer";
  } catch {
    return "Authorized Officer";
  }
}

export interface BrandedPdfOptions {
  generatedBy?: string;
  reportSubtitle?: string;
}

function drawHeader(doc: jsPDF, assets: BrandAssets, reportTitle: string, subtitle?: string) {
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.addImage(assets.logo, "PNG", MARGIN_LEFT, 10, 22, 22);

  doc.setTextColor(29, 78, 216);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(APP_NAME, MARGIN_LEFT + 28, 18);

  doc.setTextColor(51, 65, 85);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  const titleLines = doc.splitTextToSize(APP_FULL_TITLE, pageWidth - MARGIN_LEFT - MARGIN_RIGHT - 28) as string[];
  doc.text(titleLines, MARGIN_LEFT + 28, 24);

  doc.setDrawColor(191, 219, 254);
  doc.setLineWidth(0.6);
  doc.line(MARGIN_LEFT, 34, pageWidth - MARGIN_RIGHT, 34);

  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text(reportTitle, MARGIN_LEFT, 40);

  if (subtitle) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(subtitle, MARGIN_LEFT, 46);
  }
}

function drawFooter(doc: jsPDF, assets: BrandAssets, generatedBy: string, generatedAt: string) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const footerY = pageHeight - FOOTER_TOP_OFFSET;

  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.4);
  doc.line(MARGIN_LEFT, footerY - 4, pageWidth - MARGIN_RIGHT, footerY - 4);

  doc.addImage(assets.signature, "PNG", MARGIN_LEFT, footerY, 52, 15);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(`Signed by: ${generatedBy}`, MARGIN_LEFT, footerY + 20);
  doc.text(`Date: ${generatedAt}`, MARGIN_LEFT, footerY + 26);

  const stampSize = 28;
  doc.addImage(assets.stamp, "PNG", pageWidth - MARGIN_RIGHT - stampSize, footerY - 2, stampSize, stampSize);

  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text(APP_ORGANIZATION, pageWidth - MARGIN_RIGHT, pageHeight - 8, { align: "right" });
}

export async function downloadBrandedPdf(
  filename: string,
  reportTitle: string,
  lines: string[],
  options: BrandedPdfOptions = {},
) {
  const assets = await loadBrandAssets();
  const doc = new jsPDF();
  const pageHeight = doc.internal.pageSize.getHeight();
  const contentBottom = pageHeight - FOOTER_TOP_OFFSET - 6;
  const generatedAt = new Date().toLocaleString();
  const generatedBy = options.generatedBy ?? getRequesterName();

  const startPage = () => {
    drawHeader(doc, assets, reportTitle, options.reportSubtitle);
    return options.reportSubtitle ? 54 : 48;
  };

  let cursorY = startPage();

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);

  doc.text(`Generated: ${generatedAt}`, MARGIN_LEFT, cursorY);
  cursorY += LINE_HEIGHT + 2;

  for (const line of lines) {
    const wrapped = doc.splitTextToSize(line, CONTENT_WIDTH) as string[];
    for (const wrappedLine of wrapped) {
      if (cursorY > contentBottom) {
        drawFooter(doc, assets, generatedBy, generatedAt);
        doc.addPage();
        cursorY = startPage();
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(30, 41, 59);
      }
      doc.text(wrappedLine, MARGIN_LEFT, cursorY);
      cursorY += LINE_HEIGHT;
    }
  }

  drawFooter(doc, assets, generatedBy, generatedAt);
  doc.save(filename);
}

/** @deprecated Prefer downloadBrandedPdf — kept for existing call sites */
export function downloadSimplePdf(filename: string, title: string, lines: string[]) {
  void downloadBrandedPdf(filename, title, lines).catch((error) => {
    console.error("PDF export failed:", error);
    alert(error instanceof Error ? error.message : "Unable to export PDF.");
  });
}
