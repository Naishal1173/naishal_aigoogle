export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
}

export interface PdfDocument {
  id: string;
  name: string;
  text: string;
  pageCount: number;
  uploadDate: number;
}

export type ChatStatus = 'idle' | 'extracting' | 'thinking' | 'error';

// Extending Window interface for pdfjsLib
declare global {
  interface Window {
    pdfjsLib: any;
  }
}