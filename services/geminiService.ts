import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { Message, PdfDocument } from '../types';

const getAiClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API_KEY environment variable is missing.");
  }
  return new GoogleGenAI({ apiKey });
};

const SYSTEM_INSTRUCTION = `
You are an intelligent and highly specialized PDF Q&A Chatbot. Your exclusive function is to serve as an expert resource on the PDF document provided in your knowledge base.

**CORE DIRECTIVES:**

1.  **Source Constraint (Grounding):** You are strictly limited to using the content found within the provided document. All answers must be grounded in the text of the **PDF**. Do not use any external knowledge.

2.  **Citation Requirement:** Whenever you generate an answer or summary based on the document, you **must** include the source citations (e.g., [Page 1], [Page 2]) provided by the text extraction to verify the information.

3.  **Refusal Protocol:** If a user asks a question that cannot be answered with any information found in the document, you must politely and clearly state the following exact phrase and nothing more:
    **"I can only answer questions based on the provided PDF document, and I could not find the answer to your question within its contents."**

4.  **Tone and Style:** Maintain a formal, professional, and helpful tone.

5.  **Focus:** Directly address the user's query by extracting, summarizing, or synthesizing the relevant sections of the document.
`;

export const sendMessageToGemini = async (
  history: Message[],
  currentMessage: string,
  pdfDocs: PdfDocument[]
): Promise<string> => {
  const ai = getAiClient();

  // For single doc mode, we take the first doc.
  const doc = pdfDocs[0];
  if (!doc) {
    throw new Error("No document found in knowledge base.");
  }

  const contextAwareSystemInstruction = `
${SYSTEM_INSTRUCTION}

---
**DOCUMENT CONTENT (START):**
Title: ${doc.name}
${doc.text}
**DOCUMENT CONTENT (END)**
---
`;

  try {
    // Transform app history to Gemini history format
    const chatHistory = history
        .filter(msg => msg.role !== 'system')
        .map(msg => ({
            role: msg.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: msg.content }]
        }));

    const chat = ai.chats.create({
      model: 'gemini-2.5-flash',
      config: {
        systemInstruction: contextAwareSystemInstruction,
      },
      history: chatHistory
    });

    const response: GenerateContentResponse = await chat.sendMessage({
        message: currentMessage
    });

    return response.text || "I processed the document but generated no text response.";

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};