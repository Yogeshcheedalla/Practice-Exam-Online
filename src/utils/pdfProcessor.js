import * as pdfjs from 'pdfjs-dist';

// Use a known stable CDN for the worker or local mjs
pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

/**
 * Extracts all text from a PDF file.
 */
export const extractTextFromPDF = async (file, startPage = 1, endPage = 25) => {
  const arrayBuffer = await file.arrayBuffer();
  
  // Try configuring the standard standard font data path if needed
  const loadingTask = pdfjs.getDocument({ 
    data: arrayBuffer,
    useWorkerFetch: false,
    isEvalSupported: false,
    useSystemFonts: true,
  });
  
  const pdf = await loadingTask.promise;
  
  let fullText = '';
  // Ensure we don't exceed actual pages
  const actualStart = Math.max(1, startPage);
  const actualEnd = Math.min(pdf.numPages, endPage);
  
  for (let i = actualStart; i <= actualEnd; i++) {
    try {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const strings = content.items.map(item => item.str);
      fullText += strings.join(' ') + '\n';
    } catch (e) {
      console.warn(`Error extracting page ${i}:`, e);
    }
  }
  
  return fullText;
};

/**
 * Parses raw text into the structured quiz JSON format.
 * This uses a regex-based approach tailored for common certification quiz patterns.
 */
export const parseQuizText = (text) => {
  // Normalize text (remove excessive whitespace)
  const normalizedText = text.replace(/\s+/g, ' ');
  
  // Split into questions (looking for "Question [digits]" or similar patterns)
  // Pattern: "Question [id]: [instruction] [question] A) [opt] B) [opt] ... Correct Answer: [A, B]"
  // This is a complex regex because PDFs have heterogeneous layouts.
  // We'll use a safer approach: split by "Question " keyword.
  
  const questionsBatch = normalizedText.split(/Question\s+(\d+)[:\.]?\s*/i).slice(1);
  const quizJson = [];
  
  for (let i = 0; i < questionsBatch.length; i += 2) {
    const id = parseInt(questionsBatch[i]);
    const content = questionsBatch[i + 1];
    
    if (!content) continue;

    // Pattern for instruction/question: usually instruction comes first or is part of the first sentence.
    // However, the user's example shows instruction as a separate field like "Choose one."
    
    let instruction = "Choose one.";
    if (content.toLowerCase().includes("choose two")) instruction = "Each correct answer presents part of the solution. Choose two.";
    if (content.toLowerCase().includes("select three")) instruction = "Select three.";

    // Extract options
    const options = {};
    const optionMatches = content.matchAll(/([A-E])[\.\)]\s*(.*?)(?=[A-E][\.\)]|$|Correct Answer|Answer:)/gi);
    let lastOptionEnd = 0;
    
    for (const match of optionMatches) {
      options[match[1].toUpperCase()] = match[2].trim();
      lastOptionEnd = Math.max(lastOptionEnd, content.indexOf(match[0]) + match[0].length);
    }

    // Question text is usually between the start and the first option
    const firstOptionIndex = content.search(/[A-E][\.\)]/);
    const questionText = firstOptionIndex > 0 ? content.substring(0, firstOptionIndex).trim() : "Unknown Question";

    // Correct answer parsing
    const correctMatch = content.match(/(?:Correct Answer|Answer|Correct):\s*([A-E,\s&]+)/i);
    let correct = [];
    if (correctMatch) {
      correct = correctMatch[1].replace(/[\s&,]/g, '').split('').map(s => s.toUpperCase());
    }

    quizJson.push({
      id,
      instruction,
      question: questionText,
      options,
      correct: correct.length > 0 ? correct : ["A"] // Fallback
    });
  }
  
  return quizJson;
};
