import React, { useCallback, useState, useRef } from 'react';
import { Button } from './Button';

interface FileUploadProps {
  onFilesSelect: (files: File[]) => void;
  isLoading?: boolean;
}

export const FileUpload: React.FC<FileUploadProps> = ({ onFilesSelect, isLoading }) => {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (!isLoading) {
      setIsDragging(true);
    }
  }, [isLoading]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (isLoading) return;

    const droppedFiles = Array.from(e.dataTransfer.files);
    const pdfFiles = droppedFiles.filter(file => file.type === 'application/pdf');
    
    if (pdfFiles.length > 0) {
      onFilesSelect([pdfFiles[0]]);
    } else {
      if (droppedFiles.length > 0) {
        alert("Please upload a valid PDF file.");
      }
    }
  }, [onFilesSelect, isLoading]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFiles = Array.from(e.target.files);
      const pdfFiles = selectedFiles.filter(file => file.type === 'application/pdf');
      if (pdfFiles.length > 0) {
        onFilesSelect([pdfFiles[0]]);
      }
      // Reset value so the same file can be selected again if needed (e.g. after a reset)
      e.target.value = '';
    }
  };

  const handleButtonClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (isLoading) return;
    fileInputRef.current?.click();
  };

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-xl mx-auto p-8">
      <div 
        className={`
          w-full p-10 rounded-2xl border-2 border-dashed transition-all duration-200 flex flex-col items-center
          ${isDragging 
            ? 'border-blue-500 bg-blue-50 scale-102 shadow-lg' 
            : 'border-slate-300 bg-white shadow-sm hover:border-blue-400'
          }
          ${isLoading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        `}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-4">
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        
        <h3 className="text-xl font-semibold text-slate-900 mb-2">
          Upload PDF Document
        </h3>
        <p className="text-slate-500 text-center mb-6 text-sm">
          Drag and drop a PDF file here.
          <br/>
          I will analyze it to answer your questions.
        </p>

        <input 
          ref={fileInputRef}
          type="file" 
          accept=".pdf" 
          className="hidden" 
          onChange={handleInputChange}
          disabled={isLoading}
        />
        
        <Button 
          variant="primary"
          isLoading={isLoading}
          onClick={handleButtonClick}
          type="button"
        >
          Select Document
        </Button>
      </div>
    </div>
  );
};