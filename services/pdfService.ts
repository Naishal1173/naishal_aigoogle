import { PdfDocument } from '../types';

export const extractTextFromPdf = async (file: File): Promise<PdfDocument> => {
  return new Promise(async (resolve, reject) => {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = window.pdfjsLib.getDocument({ data: arrayBuffer });
      const doc = await loadingTask.promise;

      let fullText = "";
      const numPages = doc.numPages;

      for (let i = 1; i <= numPages; i++) {
        const page = await doc.getPage(i);
        const textContent = await page.getTextContent();
        
        // Basic text extraction logic - joins items with space
        const pageText = textContent.items
          // @ts-ignore - pdf.js types are loose in the window object
          .map((item: any) => item.str)
          .join(' ');
        
        // Add page marker for citation purposes
        fullText += `[Page ${i}]\n${pageText}\n\n`;
      }

      resolve({
        id: Math.random().toString(36).substring(2, 11),
        name: file.name,
        text: fullText,
        pageCount: numPages,
        uploadDate: Date.now(),
      });
    } catch (error) {
      console.error("Error extracting text from PDF:", error);
      reject(new Error("Failed to extract text from the PDF file."));
    }
  });
};