import React, { useState, useEffect } from 'react';
import { FileUpload } from './components/FileUpload';
import { MessageList } from './components/MessageList';
import { ChatInput } from './components/ChatInput';
import { extractTextFromPdf } from './services/pdfService';
import { sendMessageToGemini } from './services/geminiService';
import { saveDocument, saveMessage, getStoredData, clearStorage } from './services/storageService';
import { Message, PdfDocument, ChatStatus } from './types';

function App() {
  const [pdfDocs, setPdfDocs] = useState<PdfDocument[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [status, setStatus] = useState<ChatStatus>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Load stored data on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        const { documents, messages } = await getStoredData();
        if (documents.length > 0) {
          setPdfDocs(documents);
          setMessages(messages);
        }
      } catch (err) {
        console.error("Failed to load stored data:", err);
      }
    };
    loadData();
  }, []);

  const handleFilesSelect = async (files: File[]) => {
    // Guard: Prevent processing if no files or if already extracting
    if (files.length === 0 || status === 'extracting') return;
    
    const file = files[0];

    setStatus('extracting');
    setErrorMsg(null);

    try {
      // 1. Clear previous session from DB and State (Single Doc Mode)
      await clearStorage();
      setPdfDocs([]); 
      setMessages([]);

      // 2. Extract new document
      const doc = await extractTextFromPdf(file);
      
      // 3. Save to DB
      await saveDocument(doc);
      
      const newMessage: Message = {
        id: 'welcome_' + Date.now(),
        role: 'assistant',
        content: `I have analyzed **${doc.name}**.\n\nI am ready to answer your questions strictly based on this document.`,
        timestamp: Date.now()
      };

      await saveMessage(newMessage);

      // 4. Update state
      setPdfDocs([doc]);
      setMessages([newMessage]);
      setStatus('idle');
    } catch (err) {
      console.error(err);
      setErrorMsg("Failed to read the PDF. Please try again.");
      setStatus('error');
    }
  };

  const handleSendMessage = async (text: string) => {
    if (pdfDocs.length === 0) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      timestamp: Date.now(),
    };

    // Optimistically update UI
    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    setStatus('thinking');

    // Persist user message
    try {
      await saveMessage(userMsg);
    } catch (err) {
      console.error("Failed to save user message:", err);
    }

    try {
      const responseText = await sendMessageToGemini(newHistory, text, pdfDocs);
      
      const botMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: responseText,
        timestamp: Date.now(),
      };

      // Persist bot message
      await saveMessage(botMsg);

      setMessages(prev => [...prev, botMsg]);
      setStatus('idle');
    } catch (err) {
      console.error(err);
      const errorMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: "I encountered an error connecting to the AI service. Please check your API key and try again.",
        timestamp: Date.now(),
      };
      
      // We don't necessarily save error messages to DB, but we could.
      setMessages(prev => [...prev, errorMsg]);
      setStatus('error');
    }
  };

  const handleReset = async () => {
    try {
      await clearStorage();
      setPdfDocs([]);
      setMessages([]);
      setStatus('idle');
      setErrorMsg(null);
    } catch (err) {
      console.error("Failed to clear storage:", err);
    }
  };

  const activeDoc = pdfDocs[0];

  return (
    <div className="flex flex-col h-full bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between shadow-sm z-10">
        <div className="flex items-center space-x-3 overflow-hidden">
          <div className="w-8 h-8 flex-shrink-0 bg-blue-600 rounded-lg flex items-center justify-center text-white">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h1 className="text-xl font-bold text-slate-800 tracking-tight truncate">
            {activeDoc ? activeDoc.name : 'PDF Insight Bot'}
          </h1>
        </div>
        
        {activeDoc && (
           <div className="flex items-center space-x-3 ml-4 flex-shrink-0">
              <button 
                onClick={handleReset}
                className="text-sm font-medium text-red-600 hover:text-red-700 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors"
                title="Remove document and clear chat"
              >
                Clear / New Upload
              </button>
           </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-hidden relative flex flex-col">
        {!activeDoc ? (
          <div className="flex-1 flex flex-col justify-center items-center bg-slate-50/50">
            <FileUpload 
              onFilesSelect={handleFilesSelect} 
              isLoading={status === 'extracting'} 
            />
            {errorMsg && (
              <div className="mt-4 p-3 bg-red-50 text-red-600 rounded-lg text-sm border border-red-200">
                {errorMsg}
              </div>
            )}
            
            <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl px-6 w-full opacity-60">
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600 mb-3">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="font-semibold text-slate-900 mb-1">Grounded Answers</h3>
                <p className="text-sm text-slate-500">Answers are strictly based on the content of your document.</p>
              </div>
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center text-purple-600 mb-3">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" />
                  </svg>
                </div>
                <h3 className="font-semibold text-slate-900 mb-1">Citations</h3>
                <p className="text-sm text-slate-500">Responses cite specific pages (e.g., [Page 1]).</p>
              </div>
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                 <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center text-green-600 mb-3">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <h3 className="font-semibold text-slate-900 mb-1">Persistent Storage</h3>
                <p className="text-sm text-slate-500">Your documents and chats are saved automatically.</p>
              </div>
            </div>
          </div>
        ) : (
          <>
            <MessageList 
              messages={messages} 
              isThinking={status === 'thinking'} 
            />
            {status === 'extracting' && (
               <div className="absolute inset-x-0 bottom-[80px] flex justify-center z-20">
                 <div className="bg-blue-600 text-white text-sm py-2 px-4 rounded-full shadow-lg flex items-center space-x-2 animate-bounce">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Extracting document text...</span>
                 </div>
               </div>
            )}
            <ChatInput 
              onSend={handleSendMessage} 
              disabled={status === 'thinking' || status === 'extracting'} 
            />
          </>
        )}
      </main>
    </div>
  );
}

export default App;
