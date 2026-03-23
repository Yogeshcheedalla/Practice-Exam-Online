/**
 * Service to interact with a local Ollama instance for generating quizzes.
 */

export const generateQuizWithOllama = async (text, numQuestions, ollamaUrl, modelName, onProgress) => {
  // Safe chunk size to prevent 500 Internal Server Errors (OOM) on large local models
  const CHUNK_SIZE = 8000; 
  const chunks = [];
  for (let i = 0; i < text.length; i += CHUNK_SIZE) {
    chunks.push(text.substring(i, i + CHUNK_SIZE));
  }

  let finalQuizData = [];
  const endpoint = `${ollamaUrl.replace(/\/$/, '')}/api/chat`;
  
  // Calculate how many questions to ask per chunk if a fixed number is requested
  let questionsPerChunk = 'All';
  if (numQuestions !== 'All') {
    const totalQ = parseInt(numQuestions);
    questionsPerChunk = Math.max(1, Math.ceil(totalQ / chunks.length));
  }

  for (let i = 0; i < chunks.length; i++) {
    if (onProgress) onProgress(i + 1, chunks.length);
    
    // Stop early if we reached the required fixed number of questions
    if (numQuestions !== 'All' && finalQuizData.length >= parseInt(numQuestions)) {
      break; 
    }

    let quantityInstruction = questionsPerChunk === 'All' 
       ? 'Generate as many questions as possible to thoroughly cover this section of material.' 
       : `Generate exactly ${questionsPerChunk} questions from this section.`;

    const systemPrompt = `You are an expert educational content creator. 
Extract the core information from the provided text and generate a high-quality practice test.

Return ONLY a valid JSON array of question objects. 
Follow this exact schema for each object:
{
  "id": number,
  "instruction": string (e.g. "Choose one." or "Select two."),
  "question": string,
  "options": {
    "A": string,
    "B": string,
    "C": string,
    "D": string
  },
  "correct": string[] (array containing letters like ["A"] or ["B", "D"]),
  "explanation": string (A detailed explanation of the correct answer and why others are incorrect)
}

${quantityInstruction}`;

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: modelName,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: `Here is the text to process:\n\n${chunks[i]}` }
          ],
          format: 'json',
          stream: false,
          options: { temperature: 0.1 }
        })
      });

      if (!response.ok) {
        throw new Error(`Ollama API error: ${response.statusText}. Please reduce page range if you get a 500 error.`);
      }

      const data = await response.json();
      let content = data.message.content;
      // Strip markdown codeblocks
      content = content.replace(/```json/gi, '').replace(/```/g, '').trim();
      let parsedData = null;

      try {
        parsedData = JSON.parse(content);
      } catch (parseError) {
        console.warn("JSON Parse Error on chunk. Attempting repair...");
        if (content.trim().startsWith('[')) {
          const lastBraceIndex = content.lastIndexOf('}');
          if (lastBraceIndex !== -1) {
            content = content.substring(0, lastBraceIndex + 1) + ']';
            try {
              parsedData = JSON.parse(content);
            } catch (e2) {
              console.warn("Chunk repair failed, skipping chunk.");
              continue;
            }
          } else {
             continue; // Skip damaged chunk
          }
        } else {
           continue; // Skip damaged chunk
        }
      }
      
      let chunkQuestions = [];
      if (Array.isArray(parsedData)) {
         chunkQuestions = parsedData;
      } else if (parsedData.questions && Array.isArray(parsedData.questions)) {
         chunkQuestions = parsedData.questions;
      } else if (parsedData.quiz && Array.isArray(parsedData.quiz)) {
         chunkQuestions = parsedData.quiz;
      } else if (parsedData.question && parsedData.options && parsedData.correct) {
         // Model output a single raw question object
         chunkQuestions = [parsedData];
      } else {
        // Find if there's any nested array of objects
        const firstArr = Object.values(parsedData).find(v => Array.isArray(v) && v.length > 0 && typeof v[0] === 'object');
        if (firstArr) chunkQuestions = firstArr;
      }
      
      finalQuizData = finalQuizData.concat(chunkQuestions);

    } catch (error) {
      console.error("Chunk Processing Error:", error);
      if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
        throw new Error("Could not connect to Ollama. Make sure Ollama is running and OLLAMA_ORIGINS=\"*\" environnment variable is set to allow browser access.");
      }
      // If one chunk crashes with 500 (OOM), we can still return what we have so far!
      if (finalQuizData.length > 0) {
         console.warn("Ollama crashed mid-processing. Returning questions generated so far.");
         break;
      } else {
         throw new Error(error.message || "Failed to generate quiz via Ollama.");
      }
    }
  }

  // Re-id questions sequentially to guarantee unique IDs
  finalQuizData = finalQuizData.map((q, index) => ({ ...q, id: index + 1 }));

  // If fixed number requested, trim any excess questions
  if (numQuestions !== 'All' && finalQuizData.length > parseInt(numQuestions)) {
    finalQuizData = finalQuizData.slice(0, parseInt(numQuestions));
  }

  if (finalQuizData.length === 0) {
    throw new Error("Failed to generate any valid questions from the provided text.");
  }

  return finalQuizData;
};
