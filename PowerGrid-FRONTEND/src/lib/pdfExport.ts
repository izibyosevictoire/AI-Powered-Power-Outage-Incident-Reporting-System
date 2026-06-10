import jsPDF from "jspdf";
import {
  EUCL_ADDRESS,
  EUCL_CONTACT,
  EUCL_DEPARTMENT,
  EUCL_FULL_NAME,
} from "./brandConfig";

const MARGIN_LEFT = 18;
const MARGIN_RIGHT = 18;
const LINE_HEIGHT = 5.8;
const CONTENT_WIDTH = 174;
const FOOTER_HEIGHT = 22;

type BrandAssets = {
  logo: string;
  stamp: string;
};

let brandCache: BrandAssets | null = null;

async function pngUrlToDataUrl(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load brand asset: ${url}`);
  }
  const blob = await response.blob();
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error(`Failed to read brand asset: ${url}`));
    reader.readAsDataURL(blob);
  });
}

async function loadBrandAssets(): Promise<BrandAssets> {
  if (brandCache) return brandCache;
  const base = `${import.meta.env.BASE_URL}brand`;
  const [logo, stamp] = await Promise.all([
    pngUrlToDataUrl(`${base}/eucl-logo.png`),
    pngUrlToDataUrl(`${base}/eucl-stamp.png`),
  ]);
  brandCache = { logo, stamp };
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

function buildReferenceNumber(date: Date) {
  const yearSuffix = String(date.getFullYear()).slice(-2);
  const stamp = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, "0")}${String(date.getDate()).padStart(2, "0")}`;
  return `No PG-REP/${stamp}/${yearSuffix}/EUCL-PG/ADMIN`;
}

function formatLetterDate(date: Date) {
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export interface BrandedPdfOptions {
  generatedBy?: string;
  reportSubtitle?: string;
}

function drawHeader(doc: jsPDF, assets: BrandAssets) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const logoWidth = 92;
  const logoHeight = 24;
  const logoX = (pageWidth - logoWidth) / 2;

  doc.addImage(assets.logo, "PNG", logoX, 10, logoWidth, logoHeight);

  doc.setTextColor(30, 64, 175);
  doc.setFont("times", "normal");
  doc.setFontSize(9);
  doc.text(EUCL_DEPARTMENT, pageWidth / 2, 37, { align: "center" });

  doc.setDrawColor(30, 64, 175);
  doc.setLineWidth(0.55);
  doc.line(MARGIN_LEFT, 41, pageWidth - MARGIN_RIGHT, 41);
}

function drawLetterIntro(doc: jsPDF, reportTitle: string, subtitle: string | undefined, generatedAt: Date, startY: number) {
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFont("times", "normal");
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text("Kigali,", MARGIN_LEFT, startY);
  doc.text(buildReferenceNumber(generatedAt), MARGIN_LEFT, startY + LINE_HEIGHT);

  doc.text(`Date: ${formatLetterDate(generatedAt)}`, pageWidth - MARGIN_RIGHT, startY, { align: "right" });

  const subjectY = startY + LINE_HEIGHT * 3.2;
  doc.setFont("times", "bold");
  doc.setFontSize(11.5);
  doc.text(`Subject: ${reportTitle}`, pageWidth / 2, subjectY, { align: "center" });

  if (subtitle) {
    doc.setFont("times", "italic");
    doc.setFontSize(10);
    doc.setTextColor(51, 65, 85);
    const subtitleLines = doc.splitTextToSize(subtitle, CONTENT_WIDTH) as string[];
    let subtitleY = subjectY + LINE_HEIGHT * 1.4;
    for (const line of subtitleLines) {
      doc.text(line, pageWidth / 2, subtitleY, { align: "center" });
      subtitleY += LINE_HEIGHT;
    }
    return subtitleY + LINE_HEIGHT;
  }

  return subjectY + LINE_HEIGHT * 2;
}

function drawFooter(doc: jsPDF) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const footerLineY = pageHeight - FOOTER_HEIGHT;

  doc.setDrawColor(30, 64, 175);
  doc.setLineWidth(0.55);
  doc.line(MARGIN_LEFT, footerLineY, pageWidth - MARGIN_RIGHT, footerLineY);

  doc.setFont("times", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(30, 64, 175);
  doc.text(EUCL_ADDRESS, pageWidth / 2, footerLineY + 5, { align: "center" });
  doc.text(EUCL_CONTACT, pageWidth / 2, footerLineY + 9.5, { align: "center" });
  doc.setFontSize(7);
  doc.text(EUCL_FULL_NAME, pageWidth / 2, footerLineY + 14, { align: "center" });
}

function drawSignatureBlock(doc: jsPDF, assets: BrandAssets, generatedBy: string) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const blockBottom = pageHeight - FOOTER_HEIGHT - 8;
  const stampWidth = 48;
  const stampHeight = 16;

  doc.setFont("times", "normal");
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text("Yours sincerely,", MARGIN_LEFT, blockBottom - 24);
  doc.text("For", MARGIN_LEFT, blockBottom - 17);

  doc.setFont("times", "bold");
  doc.text(generatedBy, MARGIN_LEFT, blockBottom - 8);
  doc.setFont("times", "normal");
  doc.setFontSize(10);
  doc.text(`${EUCL_DEPARTMENT}, ${EUCL_FULL_NAME}`, MARGIN_LEFT, blockBottom - 2);

  doc.addImage(
    assets.stamp,
    "PNG",
    pageWidth - MARGIN_RIGHT - stampWidth,
    blockBottom - 22,
    stampWidth,
    stampHeight,
  );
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
  const generatedAt = new Date();
  const generatedBy = options.generatedBy ?? getRequesterName();
  const contentBottom = pageHeight - FOOTER_HEIGHT - 30;

  const startPage = (includeIntro: boolean) => {
    drawHeader(doc, assets);
    if (includeIntro) {
      return drawLetterIntro(doc, reportTitle, options.reportSubtitle, generatedAt, 48);
    }
    return 48;
  };

  let cursorY = startPage(true);

  doc.setFont("times", "normal");
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);

  doc.text("Dear Sir/Madam,", MARGIN_LEFT, cursorY);
  cursorY += LINE_HEIGHT * 1.6;
  doc.text(
    "Please find below the official report generated from the PowerGrid incident management system under EUCL.",
    MARGIN_LEFT,
    cursorY,
    { maxWidth: CONTENT_WIDTH },
  );
  cursorY += LINE_HEIGHT * 2.2;

  for (const line of lines) {
    const wrapped = doc.splitTextToSize(line, CONTENT_WIDTH) as string[];
    for (const wrappedLine of wrapped) {
      if (cursorY > contentBottom) {
        drawFooter(doc);
        doc.addPage();
        cursorY = startPage(false);
        doc.setFont("times", "normal");
        doc.setFontSize(10.5);
        doc.setTextColor(15, 23, 42);
      }
      doc.text(wrappedLine, MARGIN_LEFT, cursorY);
      cursorY += LINE_HEIGHT;
    }
  }

  if (cursorY > contentBottom - 26) {
    drawFooter(doc);
    doc.addPage();
    cursorY = startPage(false);
  }

  drawSignatureBlock(doc, assets, generatedBy);
  drawFooter(doc);
  doc.save(filename);
}

/** @deprecated Prefer downloadBrandedPdf  -  kept for existing call sites */
export function downloadSimplePdf(filename: string, title: string, lines: string[]) {
  void downloadBrandedPdf(filename, title, lines).catch((error) => {
    console.error("PDF export failed:", error);
    alert(error instanceof Error ? error.message : "Unable to export PDF.");
  });
}
