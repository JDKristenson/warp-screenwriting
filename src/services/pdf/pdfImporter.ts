/**
 * PDF Importer
 * 
 * Uses pdf.js to extract text from PDF screenplays,
 * then parses into structured screenplay elements.
 */

import * as pdfjsLib from 'pdfjs-dist';
import { parseScreenplayText, toTipTapDocument } from '../formatting/screenplayParser';

// Set up pdf.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

export interface ImportResult {
  success: boolean;
  title: string;
  content: object; // TipTap document
  pageCount: number;
  error?: string;
}

/**
 * Import a PDF file and convert to TipTap document
 */
export async function importPDF(file: File): Promise<ImportResult> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    
    const allLines: string[] = [];
    
    // Extract text from each page
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      
      // Group text items by Y position to form lines
      const lineMap = new Map<number, { x: number; text: string }[]>();
      
      for (const item of textContent.items) {
        if ('str' in item && item.str.trim()) {
          // Round Y to group items on same line (PDFs can have slight variations)
          const y = Math.round(item.transform[5]);
          const x = Math.round(item.transform[4]);
          
          if (!lineMap.has(y)) {
            lineMap.set(y, []);
          }
          lineMap.get(y)!.push({ x, text: item.str });
        }
      }
      
      // Sort lines by Y position (top to bottom, so descending Y)
      const sortedYs = Array.from(lineMap.keys()).sort((a, b) => b - a);
      
      for (const y of sortedYs) {
        const items = lineMap.get(y)!;
        // Sort items by X position (left to right)
        items.sort((a, b) => a.x - b.x);
        const lineText = items.map(i => i.text).join(' ');
        allLines.push(lineText);
      }
      
      // Add empty line between pages
      if (pageNum < pdf.numPages) {
        allLines.push('');
      }
    }
    
    // Parse the extracted text
    const parsed = parseScreenplayText(allLines);
    const content = toTipTapDocument(parsed);
    
    // Use filename as title if we couldn't extract one
    let title = parsed.title;
    if (title === 'Imported Screenplay') {
      title = file.name.replace(/\.pdf$/i, '');
    }
    
    return {
      success: true,
      title,
      content,
      pageCount: pdf.numPages,
    };
  } catch (error) {
    console.error('PDF import failed:', error);
    return {
      success: false,
      title: '',
      content: {},
      pageCount: 0,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Import from a URL (for loading sample scripts)
 */
export async function importPDFFromURL(url: string): Promise<ImportResult> {
  try {
    const response = await fetch(url);
    const blob = await response.blob();
    const file = new File([blob], 'imported.pdf', { type: 'application/pdf' });
    return importPDF(file);
  } catch (error) {
    console.error('PDF import from URL failed:', error);
    return {
      success: false,
      title: '',
      content: {},
      pageCount: 0,
      error: error instanceof Error ? error.message : 'Failed to fetch PDF',
    };
  }
}
