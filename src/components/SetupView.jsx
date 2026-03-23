import React, { useState, useEffect } from 'react';
import { FileText, Play, Upload, HelpCircle, Loader2, Download, Trash2, Cpu, Settings } from 'lucide-react';
import { extractTextFromPDF, parseQuizText } from '../utils/pdfProcessor';
import { generateQuizWithOllama } from '../services/OllamaService';

const SetupView = ({ onStart }) => {
  // Config State
  const [ollamaUrl, setOllamaUrl] = useState(localStorage.getItem('pg_ollama_url') || 'http://localhost:11434');
  const [ollamaModel, setOllamaModel] = useState(localStorage.getItem('pg_ollama_model') || 'llama3.1');
  const [showSettings, setShowSettings] = useState(false);
  
  // Test Generation State
  const [numQuestions, setNumQuestions] = useState(10);
  const [startPage, setStartPage] = useState(1);
  const [endPage, setEndPage] = useState(25);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [pasteJsonText, setPasteJsonText] = useState('');
  
  // Test Bank State
  const [savedTests, setSavedTests] = useState([]);
  const [selectedTestId, setSelectedTestId] = useState('');
  const [timer, setTimer] = useState(40);
  const [rangeStart, setRangeStart] = useState(1);
  const [rangeEnd, setRangeEnd] = useState(10);

  useEffect(() => {
    // Load saved tests from local storage on mount
    const saved = JSON.parse(localStorage.getItem('practice_generator_tests')) || [];
    setSavedTests(saved);
    if (saved.length > 0 && !selectedTestId) {
      setSelectedTestId(saved[0].id);
      setRangeEnd(saved[0].data.length);
    }
  }, []);

  useEffect(() => {
    const active = savedTests.find(t => t.id === selectedTestId);
    if (active) {
      setRangeStart(1);
      setRangeEnd(active.data.length);
    }
  }, [selectedTestId, savedTests]);

  useEffect(() => {
    localStorage.setItem('pg_ollama_url', ollamaUrl);
    localStorage.setItem('pg_ollama_model', ollamaModel);
  }, [ollamaUrl, ollamaModel]);

  const saveTestToBank = (quizData, title) => {
    const newTest = {
      id: `test_${Date.now()}`,
      title: title,
      date: new Date().toLocaleDateString(),
      data: quizData
    };
    const updatedTests = [newTest, ...savedTests];
    setSavedTests(updatedTests);
    localStorage.setItem('practice_generator_tests', JSON.stringify(updatedTests));
    setSelectedTestId(newTest.id);
  };

  const deleteTest = (id) => {
    if(!window.confirm("Delete this saved test?")) return;
    const updated = savedTests.filter(t => t.id !== id);
    setSavedTests(updated);
    localStorage.setItem('practice_generator_tests', JSON.stringify(updated));
    if (selectedTestId === id) setSelectedTestId(updated.length > 0 ? updated[0].id : '');
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setIsProcessing(true);
    setStatusText('Processing File...');
    try {
      if (file.type === 'application/pdf') {
        setStatusText('Extracting Text from PDF...');
        const text = await extractTextFromPDF(file, parseInt(startPage) || 1, parseInt(endPage) || 25);
        
        setStatusText(`Generating with Ollama (${ollamaModel})...`);
        const json = await generateQuizWithOllama(
          text, 
          numQuestions, 
          ollamaUrl, 
          ollamaModel,
          (current, total) => {
             setStatusText(`Ollama: Processing chunk ${current} of ${total}...`);
          }
        );
        
        saveTestToBank(json, file.name.replace('.pdf', '') + ' (AI Generated)');
        alert(`Successfully generated ${json.length} questions!`);
      } else {
        const text = await file.text();
        const json = JSON.parse(text);
        saveTestToBank(json, file.name + ' (Imported)');
      }
    } catch (error) {
      console.error("Error processing file:", error);
      alert(`Failed: ${error.message}`);
    } finally {
      setIsProcessing(false);
      setStatusText('');
      event.target.value = ''; // Reset input
    }
  };

  const handlePasteImport = () => {
    try {
      const json = JSON.parse(pasteJsonText);
      if (!Array.isArray(json)) {
          throw new Error("Pasted JSON must be an array of questions.");
      }
      saveTestToBank(json, `Pasted Test (${new Date().toLocaleTimeString()})`);
      setPasteJsonText('');
      alert(`Successfully imported ${json.length} questions!`);
    } catch(e) {
      alert('Invalid JSON format: ' + e.message);
    }
  };


  const handleStart = () => {
    const testToRun = savedTests.find(t => t.id === selectedTestId);
    if (!testToRun) {
      alert("Please generate or select a test first.");
      return;
    }

    const start = Math.max(1, parseInt(rangeStart) || 1);
    const end = Math.min(testToRun.data.length, parseInt(rangeEnd) || testToRun.data.length);

    if (start > end) {
      alert("Range Start must be less than or equal to Range End.");
      return;
    }

    const slicedData = testToRun.data.slice(start - 1, end);
    onStart(slicedData, timer);
  };

  return (
    <div className="setup-layout fade-in">
      <div className="sidebar premium-card">
        <div className="header">
          <div className="icon-box" style={{display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white'}}>
            <Cpu size={28} />
          </div>
          <div className="header-text">
            <h1>Practice Generator</h1>
            <p>AI-Powered Adaptive Testing</p>
          </div>
        </div>

        {/* Test Bank Selection */}
        <div className="form-group">
          <label>Select Test Bank</label>
          <div className="test-list-container">
            {savedTests.length === 0 ? (
              <div className="empty-state">No tests saved. Upload a PDF to generate one.</div>
            ) : (
              <div className="test-list">
                {savedTests.map(test => (
                  <div 
                    key={test.id} 
                    className={`test-item ${selectedTestId === test.id ? 'selected' : ''}`}
                    onClick={() => setSelectedTestId(test.id)}
                  >
                    <div className="test-info">
                      <span className="test-title" title={test.title}>{test.title}</span>
                      <span className="test-meta">{test.data.length} Qs • {test.date}</span>
                    </div>
                    <button className="btn-icon-small" onClick={(e) => { e.stopPropagation(); deleteTest(test.id); }} title="Delete Test">
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="form-group">
          <label>Timer (minutes)</label>
          <div className="timer-input-wrapper">
            <input 
              type="number" 
              value={timer} 
              onChange={(e) => setTimer(parseInt(e.target.value) || 0)} 
            />
            <span>0 = no timer</span>
          </div>
        </div>

        <div className="form-group">
          <label>Question Range</label>
          <div style={{display: 'flex', gap: '8px', alignItems: 'center'}}>
            <input 
              type="number" 
              min="1" 
              value={rangeStart} 
              onChange={(e) => setRangeStart(e.target.value)} 
              style={{width: '70px'}} 
            />
            <span style={{color: 'var(--text-secondary)'}}>to</span>
            <input 
              type="number" 
              min="1" 
              max={savedTests.find(t => t.id === selectedTestId)?.data.length || 10}
              value={rangeEnd} 
              onChange={(e) => setRangeEnd(e.target.value)} 
              style={{width: '70px'}} 
            />
          </div>
          <span style={{fontSize: '0.75rem', color: 'var(--text-secondary)'}}>
             Max: {savedTests.find(t => t.id === selectedTestId)?.data.length || 0} questions
          </span>
        </div>

        <div className="actions">
          <button className="btn-primary" onClick={handleStart} disabled={savedTests.length === 0}>
            <Play size={16} style={{marginRight: '8px', display: 'inline'}}/> Start Exam
          </button>
        </div>

        {/* AI Generation Zone */}
        <div className="upload-section">
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px'}}>
            <h3>Architect New Exam</h3>
          </div>
          
          <div className="settings-panel" style={{display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px'}}>
             <div className="form-group mini">
               <label>Local Ollama URL</label>
               <input type="text" value={ollamaUrl} onChange={e => setOllamaUrl(e.target.value)} />
             </div>
             
             <div className="form-group mini">
               <label>Model Name</label>
               <div style={{display: 'flex', gap: '8px'}}>
                 <input 
                   type="text" 
                   value={ollamaModel} 
                   onChange={e => setOllamaModel(e.target.value)} 
                   placeholder="e.g. glm-4.7-flash:latest"
                   style={{flex: 1}}
                 />
                 <button 
                   className="btn-outline" 
                   style={{padding: '6px 12px', fontSize: '0.8rem'}}
                   onClick={async () => {
                     try {
                       const res = await fetch(`${ollamaUrl.replace(/\/$/, '')}/api/tags`);
                       if (!res.ok) throw new Error();
                       const data = await res.json();
                       const models = data.models.map(m => m.name);
                       if (models.length > 0) {
                         setOllamaModel(models[0]);
                         alert(`Found ${models.length} models. Auto-selected: ${models[0]}`);
                       } else {
                         alert("No models found in Ollama.");
                       }
                     } catch (e) {
                       alert("Could not fetch models. Check URL or CORS settings. You must manually type 'glm-4.7-flash:latest' or your model name.");
                     }
                   }}
                 >
                   Detect Local Models
                 </button>
               </div>
             </div>
          </div>

          <div style={{display: 'flex', gap: '12px', marginBottom: '12px'}}>
            <div className="form-group mini" style={{flex: 1}}>
              <label>No. of Questions</label>
              <select value={numQuestions} onChange={e => setNumQuestions(e.target.value)}>
                <option value="5">5 Qs</option>
                <option value="10">10 Qs</option>
                <option value="20">20 Qs</option>
                <option value="50">50 Qs</option>
                <option value="All">All possible</option>
              </select>
            </div>
            <div className="form-group mini" style={{flex: 1}}>
              <label>Page Range</label>
              <div style={{display: 'flex', gap: '4px', alignItems: 'center'}}>
                <input type="number" min="1" value={startPage} onChange={e => setStartPage(e.target.value)} placeholder="Start" style={{width: '100%', padding: '6px'}} />
                <span style={{color: 'var(--text-secondary)', fontSize: '0.8rem'}}>-</span>
                <input type="number" min="1" value={endPage} onChange={e => setEndPage(e.target.value)} placeholder="End" style={{width: '100%', padding: '6px'}} />
              </div>
            </div>
          </div>

          <label className={`upload-btn ${isProcessing ? 'processing' : ''}`}>
            {isProcessing ? <Loader2 className="animate-spin" size={20} /> : <Upload size={20} />} 
            <div style={{display: 'flex', flexDirection: 'column'}}>
              <span>{isProcessing ? 'Working...' : 'Upload PDF & Generate'}</span>
              {isProcessing && <span style={{fontSize: '0.75rem', color: 'var(--text-secondary)'}}>{statusText}</span>}
            </div>
            <input type="file" accept="application/pdf,application/json" hidden onChange={handleFileUpload} disabled={isProcessing}/>
          </label>
          
          <div className="json-paste-section" style={{marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '8px', borderTop: '1px solid var(--border)', paddingTop: '16px'}}>
            <label style={{fontSize: '0.85rem', color: 'var(--text-secondary)'}}>Or Paste Raw JSON Test:</label>
            <textarea 
               value={pasteJsonText} 
               onChange={e => setPasteJsonText(e.target.value)} 
               placeholder='[{"question": "...", "options": {"A": "..."}, "correct": ["A"]}]'
               style={{height: '60px', padding: '8px', borderRadius: '6px', border: '1px solid var(--border)', background: 'var(--bg-body)', color: 'var(--text-main)', resize: 'vertical', fontFamily: 'monospace', fontSize: '12px'}}
            />
            <button className="btn-outline" onClick={handlePasteImport} disabled={!pasteJsonText.trim()} style={{padding: '8px', fontSize: '0.85rem'}}>
              Import Pasted JSON
            </button>
          </div>
        </div>
      </div>

      {/* Main Preview */}
      <div className="main-content premium-card">
        <div className="placeholder-content">
          {savedTests.find(t => t.id === selectedTestId) ? (() => {
            const activeTest = savedTests.find(t => t.id === selectedTestId);
            return (
              <div className="preview-active">
                <h2>{activeTest.title}</h2>
                <p className="summary">{activeTest.data?.length || 0} Questions Loaded • Generated locally via Ollama</p>
                <div className="divider"></div>
                <div className="scroll-preview">
                  {activeTest.data?.slice(0, 5).map(q => (
                    <div key={q.id} className="preview-item">
                      <strong>Q{q.id}:</strong> {q.question ? q.question.substring(0, 120) : "Malformed question missing 'question' field"}...
                    </div>
                  ))}
                  {activeTest.data?.length > 5 && <p className="more">...and {activeTest.data.length - 5} more questions</p>}
                </div>
              </div>
            );
          })() : (
            <>
              <h2>Welcome to Practice Generator</h2>
              <p className="summary">Your local AI-powered test architect.</p>
              <div className="divider"></div>
              <p className="description">
                Upload a document on the left sidebar. The system will use your local Ollama instance to analyze the text and generate a complete practice exam with explanations.
              </p>
            </>
          )}
        </div>
      </div>

      <style jsx>{`
        .setup-layout {
          display: flex;
          gap: 24px;
          padding: 40px;
          max-width: 1200px;
          margin: 0 auto;
          min-height: 100vh;
        }

        .sidebar {
          width: 380px;
          padding: 24px;
          display: flex;
          flex-direction: column;
          gap: 24px;
          max-height: calc(100vh - 80px);
          overflow-y: auto;
        }

        .header {
          display: flex;
          gap: 16px;
          align-items: center;
        }

        .icon-box {
          width: 48px;
          height: 48px;
          background: linear-gradient(135deg, var(--primary), #3a86ff);
          border-radius: 12px;
          box-shadow: 0 4px 12px rgba(0, 120, 212, 0.3);
        }

        .header-text h1 {
          font-size: 1.25rem;
          font-weight: 700;
          color: var(--text-main);
          letter-spacing: -0.5px;
        }

        .header-text p {
          font-size: 0.85rem;
          color: var(--text-secondary);
        }

        .form-group {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .mini {
          gap: 4px;
        }
        .mini label {
          font-size: 0.75rem;
          color: var(--text-secondary);
        }
        .mini input, .mini select {
          padding: 6px 10px;
          font-size: 0.85rem;
        }

        label {
          font-size: 0.9rem;
          font-weight: 600;
          color: var(--text-main);
        }

        select, input {
          width: 100%;
          padding: 8px 12px;
          border: 1px solid var(--border);
          border-radius: 6px;
          background: var(--bg-body);
          color: var(--text-main);
          transition: 0.2s ease;
        }
        select:focus, input:focus {
          border-color: var(--primary);
          outline: none;
        }

        .timer-input-wrapper {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .timer-input-wrapper input {
          width: 80px;
        }

        .timer-input-wrapper span {
          font-size: 0.8rem;
          color: var(--text-secondary);
        }

        .actions {
          display: flex;
          gap: 12px;
        }

        .actions button {
          flex: 1;
        }

        /* Test List Details */
        .test-list-container {
          border: 1px solid var(--border);
          border-radius: 8px;
          max-height: 200px;
          overflow-y: auto;
          background: var(--bg-body);
        }

        .empty-state {
          padding: 16px;
          text-align: center;
          font-size: 0.85rem;
          color: var(--text-secondary);
        }

        .test-list {
          display: flex;
          flex-direction: column;
        }

        .test-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px;
          cursor: pointer;
          border-bottom: 1px solid var(--border);
          transition: background 0.2s;
        }
        .test-item:last-child {
          border-bottom: none;
        }
        .test-item:hover {
          background: rgba(0, 120, 212, 0.05);
        }
        .test-item.selected {
          background: rgba(0, 120, 212, 0.1);
          border-left: 3px solid var(--primary);
        }

        .test-info {
          display: flex;
          flex-direction: column;
          gap: 4px;
          overflow: hidden;
        }

        .test-title {
          font-size: 0.9rem;
          font-weight: 600;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .test-meta {
          font-size: 0.75rem;
          color: var(--text-secondary);
        }

        .btn-icon-small {
          background: transparent;
          border: none;
          color: var(--text-secondary);
          cursor: pointer;
          padding: 4px;
          border-radius: 4px;
        }
        .btn-icon-small:hover {
          background: rgba(0,0,0,0.05);
          color: #ef4444; /* danger color on hover for delete */
        }

        .settings-panel {
          background: rgba(0,0,0,0.02);
          padding: 12px;
          border-radius: 8px;
          margin-bottom: 16px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          border: 1px solid var(--border);
        }

        .upload-section {
          margin-top: auto;
          border-top: 1px solid var(--border);
          padding-top: 24px;
        }
        
        .upload-section h3 {
          font-size: 1rem;
          font-weight: 600;
        }
        
        .upload-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          padding: 16px;
          border: 2px dashed var(--primary);
          border-radius: 8px;
          background: rgba(0, 120, 212, 0.05);
          color: var(--primary);
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }
        
        .upload-btn:hover:not(.processing) {
          background: rgba(0, 120, 212, 0.1);
        }

        .upload-btn.processing {
          border-color: var(--text-secondary);
          color: var(--text-secondary);
          cursor: not-allowed;
        }

        .animate-spin {
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        .main-content {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 48px;
          position: relative;
        }

        .main-content::after {
          content: '';
          position: absolute;
          right: 20px;
          top: 50%;
          transform: translateY(-50%);
          width: 12px;
          height: 2px;
          background: var(--primary);
        }

        .placeholder-content {
          text-align: left;
          width: 100%;
          max-width: 600px;
        }

        .placeholder-content h2 {
          font-size: 1.5rem;
          font-weight: 700;
          margin-bottom: 8px;
          letter-spacing: -0.5px;
        }

        .summary {
          font-size: 0.95rem;
          color: var(--text-secondary);
          margin-bottom: 24px;
        }

        .divider {
          height: 1px;
          background: var(--border);
          margin-bottom: 24px;
        }

        .description {
          font-size: 0.95rem;
          color: var(--text-secondary);
          line-height: 1.5;
        }

        .preview-active h2 {
          color: var(--primary);
        }

        .scroll-preview {
          display: flex;
          flex-direction: column;
          gap: 16px;
          max-height: 400px;
          overflow-y: auto;
          padding-right: 12px;
        }

        .preview-item {
          font-size: 0.95rem;
          color: var(--text-main);
          padding: 16px;
          background: var(--bg-body);
          border-radius: 8px;
          border: 1px solid var(--border);
          line-height: 1.5;
        }

        .more {
          font-size: 0.85rem;
          color: var(--text-secondary);
          font-style: italic;
          margin-top: 4px;
        }
        
        /* Custom Scrollbar for previews */
        ::-webkit-scrollbar {
          width: 6px;
        }
        ::-webkit-scrollbar-track {
          background: transparent;
        }
        ::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 10px;
        }
        ::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }
      `}</style>
    </div>
  );
};

export default SetupView;
