import jsPDF from "jspdf";

export function downloadSimplePdf(filename: string, title: string, lines: string[]) {
  const doc = new jsPDF();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginTop = 20;
  const marginBottom = 20;
  const lineHeight = 7;
  let cursorY = marginTop;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text(title, 14, cursorY);
  cursorY += 10;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);

  for (const line of lines) {
    if (cursorY > pageHeight - marginBottom) {
      doc.addPage();
      cursorY = marginTop;
    }
    const wrapped = doc.splitTextToSize(line, 180) as string[];
    for (const wrappedLine of wrapped) {
      if (cursorY > pageHeight - marginBottom) {
        doc.addPage();
        cursorY = marginTop;
      }
      doc.text(wrappedLine, 14, cursorY);
      cursorY += lineHeight;
    }
  }

  doc.save(filename);
}
