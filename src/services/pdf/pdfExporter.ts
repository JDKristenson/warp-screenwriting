/**
 * PDF Exporter
 * 
 * Generates industry-standard screenplay PDFs using jsPDF.
 * 
 * Industry standards:
 * - Courier 12pt font
 * - US Letter (8.5" x 11")
 * - Margins: 1.5" left, 1" right, 1" top/bottom
 * - ~55 lines per page
 * - Page numbers top right, starting page 2
 */

import { jsPDF } from 'jspdf';

// Page dimensions in points (72 points per inch)
const PAGE_WIDTH = 8.5 * 72; // 612
// const PAGE_HEIGHT = 11 * 72; // 792 - not used, jsPDF handles page height
const MARGIN_LEFT = 1.5 * 72; // 108
const MARGIN_RIGHT = 1 * 72; // 72
const MARGIN_TOP = 1 * 72; // 72
// const MARGIN_BOTTOM = 1 * 72; // 72 - not used, handled by LINES_PER_PAGE

// Element-specific margins (from left edge of page)
const ELEMENT_MARGINS = {
  sceneHeading: 1.5 * 72,
  action: 1.5 * 72,
  character: 3.7 * 72,
  dialogue: 2.5 * 72,
  parenthetical: 3.1 * 72,
  transition: 1.5 * 72, // Right-aligned, but we'll handle that separately
};

// Max widths for each element type
const ELEMENT_WIDTHS = {
  sceneHeading: PAGE_WIDTH - MARGIN_LEFT - MARGIN_RIGHT,
  action: PAGE_WIDTH - MARGIN_LEFT - MARGIN_RIGHT,
  character: 3 * 72, // ~3 inches
  dialogue: 3.5 * 72, // ~3.5 inches
  parenthetical: 2.5 * 72, // ~2.5 inches
  transition: PAGE_WIDTH - MARGIN_LEFT - MARGIN_RIGHT,
};

const LINE_HEIGHT = 12; // 12 points for Courier 12pt
const LINES_PER_PAGE = 55;

interface TipTapNode {
  type: string;
  content?: TipTapNode[];
  text?: string;
}

interface TipTapDocument {
  type: 'doc';
  content: TipTapNode[];
}

/**
 * Export TipTap document to PDF
 */
export function exportToPDF(document: TipTapDocument, _title: string): Blob {
  const doc = new jsPDF({
    unit: 'pt',
    format: 'letter',
  });

  // Set Courier font
  doc.setFont('courier', 'normal');
  doc.setFontSize(12);

  let currentY = MARGIN_TOP;
  let currentPage = 1;
  let lineCount = 0;

  const addPage = () => {
    doc.addPage();
    currentPage++;
    currentY = MARGIN_TOP;
    lineCount = 0;
    
    // Add page number (top right, starting page 2)
    if (currentPage > 1) {
      doc.setFontSize(12);
      const pageNumText = `${currentPage}.`;
      const textWidth = doc.getTextWidth(pageNumText);
      doc.text(pageNumText, PAGE_WIDTH - MARGIN_RIGHT - textWidth, MARGIN_TOP - 24);
    }
  };

  const checkPageBreak = (linesNeeded: number = 1) => {
    if (lineCount + linesNeeded > LINES_PER_PAGE) {
      addPage();
    }
  };

  const addText = (
    text: string,
    leftMargin: number,
    maxWidth: number,
    options: { uppercase?: boolean; rightAlign?: boolean } = {}
  ) => {
    let processedText = text;
    if (options.uppercase) {
      processedText = text.toUpperCase();
    }

    // Word wrap
    const lines = doc.splitTextToSize(processedText, maxWidth);

    for (const line of lines) {
      checkPageBreak();
      
      let x = leftMargin;
      if (options.rightAlign) {
        const textWidth = doc.getTextWidth(line);
        x = PAGE_WIDTH - MARGIN_RIGHT - textWidth;
      }
      
      doc.text(line, x, currentY);
      currentY += LINE_HEIGHT;
      lineCount++;
    }
  };

  const addElement = (node: TipTapNode) => {
    const text = getNodeText(node);
    if (!text.trim()) return;

    const type = node.type as keyof typeof ELEMENT_MARGINS;
    const leftMargin = ELEMENT_MARGINS[type] || MARGIN_LEFT;
    const maxWidth = ELEMENT_WIDTHS[type] || (PAGE_WIDTH - MARGIN_LEFT - MARGIN_RIGHT);

    // Add spacing before certain elements
    if (type === 'sceneHeading' && lineCount > 0) {
      checkPageBreak(2);
      currentY += LINE_HEIGHT;
      lineCount++;
    }

    if (type === 'character') {
      currentY += LINE_HEIGHT * 0.5; // Half line before character
    }

    switch (type) {
      case 'sceneHeading':
        doc.setFont('courier', 'bold');
        addText(text, leftMargin, maxWidth, { uppercase: true });
        doc.setFont('courier', 'normal');
        break;

      case 'transition':
        addText(text, leftMargin, maxWidth, { uppercase: true, rightAlign: true });
        break;

      case 'character':
        addText(text, leftMargin, maxWidth, { uppercase: true });
        break;

      case 'parenthetical':
        addText(`(${text})`, leftMargin, maxWidth);
        break;

      default:
        addText(text, leftMargin, maxWidth);
    }
  };

  // Process document
  if (document.content) {
    for (const node of document.content) {
      addElement(node);
    }
  }

  // Return as blob
  return doc.output('blob');
}

/**
 * Extract text from a TipTap node
 */
function getNodeText(node: TipTapNode): string {
  if (node.text) {
    return node.text;
  }
  if (node.content) {
    return node.content.map(getNodeText).join('');
  }
  return '';
}

/**
 * Download PDF
 */
export function downloadPDF(document: TipTapDocument, title: string) {
  const blob = exportToPDF(document, title);
  const url = URL.createObjectURL(blob);
  const link = window.document.createElement('a');
  link.href = url;
  link.download = `${title.replace(/[^a-z0-9]/gi, '_')}.pdf`;
  window.document.body.appendChild(link);
  link.click();
  window.document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
