import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, CheckCircle, Clock } from 'lucide-react';

const QuizView = ({ data, timer, onEnd }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(timer * 60);
  const [showResults, setShowResults] = useState(false);

  useEffect(() => {
    if (timer > 0 && timeLeft > 0 && !showResults) {
      const interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
      return () => clearInterval(interval);
    } else if (timeLeft === 0 && !showResults) {
      setShowResults(true);
    }
  }, [timeLeft, timer, showResults]);

  const currentQuestion = data[currentIndex];
  
  const handleOptionToggle = (optionKey) => {
    const isMultiSelect = currentQuestion.instruction.toLowerCase().includes('choose two') || 
                          currentQuestion.instruction.toLowerCase().includes('select three');
    
    setAnswers(prev => {
      const currentAnswers = prev[currentIndex] || [];
      if (isMultiSelect) {
        if (currentAnswers.includes(optionKey)) {
          return { ...prev, [currentIndex]: currentAnswers.filter(k => k !== optionKey) };
        } else {
          return { ...prev, [currentIndex]: [...currentAnswers, optionKey] };
        }
      } else {
        return { ...prev, [currentIndex]: [optionKey] };
      }
    });
  };

  const calculateScore = () => {
    let score = 0;
    data.forEach((q, idx) => {
      const userAns = answers[idx] || [];
      const correctAns = q.correct;
      if (userAns.length === correctAns.length && userAns.every(val => correctAns.includes(val))) {
        score++;
      }
    });
    return score;
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (showResults) {
    const score = calculateScore();
    return (
      <div className="results-view fade-in">
        <div className="premium-card results-card text-center">
          <CheckCircle size={64} color="#28a745" />
          <h2>Test Completed!</h2>
          <p className="score-summary">You scored <strong>{score}</strong> out of <strong>{data.length}</strong></p>
          <div className="score-ring">
            <span>{Math.round((score / data.length) * 100)}%</span>
          </div>
          <button className="btn-primary mt-4" onClick={onEnd} style={{marginTop: '16px'}}>Back to Home</button>
        </div>

        <div className="review-section">
          <h3>Explanation & Review</h3>
          {data.map((q, idx) => {
            const userAns = answers[idx] || [];
            const isFullyCorrect = userAns.length === q.correct.length && userAns.every(val => q.correct.includes(val));
            return (
              <div key={idx} className={`review-card ${isFullyCorrect ? 'correct-card' : 'incorrect-card'}`}>
                <div className="q-header">
                  <span className="q-num">Q{idx + 1}</span>
                  <span className="q-status">{isFullyCorrect ? '✅ Correct' : '❌ Incorrect'}</span>
                </div>
                <h4>{q.question}</h4>
                <div className="review-options">
                  {Object.entries(q.options).map(([key, value]) => {
                    const isSelected = userAns.includes(key);
                    const isActualCorrect = q.correct.includes(key);
                    let optClass = '';
                    if (isActualCorrect) optClass = 'actual-correct';
                    else if (isSelected && !isActualCorrect) optClass = 'user-incorrect';
                    
                    return (
                      <div key={key} className={`review-opt ${optClass}`}>
                        <strong>{key}:</strong> {value}
                      </div>
                    );
                  })}
                </div>
                {q.explanation && (
                  <div className="explanation-box">
                    <strong>Explanation:</strong>
                    <p>{q.explanation}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <style jsx>{`
          .results-view {
            display: flex;
            flex-direction: column;
            align-items: center;
            min-height: 100vh;
            padding: 40px 24px;
            gap: 32px;
          }
          .results-card {
            max-width: 400px;
            width: 100%;
            padding: 48px 32px;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 20px;
            text-align: center;
          }
          .score-summary {
            font-size: 1.1rem;
            color: var(--text-secondary);
          }
          .score-ring {
            width: 120px;
            height: 120px;
            border: 8px solid #f3f2f1;
            border-top: 8px solid var(--primary);
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 1.5rem;
            font-weight: 700;
            color: var(--primary);
          }
          .review-section {
            width: 100%;
            max-width: 800px;
            display: flex;
            flex-direction: column;
            gap: 16px;
          }
          .review-section h3 {
            margin-bottom: 16px;
            font-size: 1.5rem;
            color: var(--text-main);
          }
          .review-card {
            background: white;
            border: 1px solid var(--border);
            border-radius: 8px;
            padding: 24px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.05);
          }
          .correct-card { border-left: 4px solid #10b981; }
          .incorrect-card { border-left: 4px solid #ef4444; }
          
          .q-header {
            display: flex;
            justify-content: space-between;
            margin-bottom: 12px;
          }
          .q-num { font-weight: bold; color: var(--text-secondary); }
          .q-status { font-weight: 600; font-size: 0.9rem; }
          .review-card h4 { margin-bottom: 16px; font-size: 1.1rem; }
          
          .review-options {
            display: flex;
            flex-direction: column;
            gap: 8px;
            margin-bottom: 16px;
          }
          .review-opt {
            padding: 12px;
            background: #f8f9fa;
            border-radius: 6px;
            border: 1px solid var(--border);
            font-size: 0.95rem;
          }
          .actual-correct {
            background: rgba(16, 185, 129, 0.1);
            border-color: #10b981;
          }
          .user-incorrect {
            background: rgba(239, 68, 68, 0.1);
            border-color: #ef4444;
          }
          .explanation-box {
            background: rgba(0, 120, 212, 0.05);
            padding: 16px;
            border-radius: 8px;
            border-left: 3px solid var(--primary);
            font-size: 0.95rem;
            line-height: 1.5;
            color: var(--text-secondary);
          }
          .explanation-box strong {
            color: var(--primary);
            display: block;
            margin-bottom: 8px;
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="quiz-layout fade-in">
      <div className="quiz-header premium-card">
        <div className="quiz-info">
          <h3>Question {currentIndex + 1} of {data.length}</h3>
          <p>{currentQuestion.instruction}</p>
        </div>
        {timer > 0 && (
          <div className="timer-badge">
            <Clock size={16} />
            <span>{formatTime(timeLeft)}</span>
          </div>
        )}
      </div>

      <div className="question-container premium-card">
        <h2 className="question-text">{currentQuestion?.question || "Question text missing"}</h2>
        
        <div className="options-list">
          {Object.entries(currentQuestion?.options || {}).map(([key, value]) => {
            const userAns = answers[currentIndex] || [];
            const safeCorrect = Array.isArray(currentQuestion?.correct) ? currentQuestion.correct : [];
            const isFullyAnswered = userAns.length > 0 && userAns.length === safeCorrect.length;
            const isSelected = userAns.includes(key);
            const isActualCorrect = safeCorrect.includes(key);
            
            let optClass = '';
            if (isSelected) optClass += ' selected';
            if (isFullyAnswered) {
              if (isActualCorrect) optClass += ' actual-correct';
              else if (isSelected && !isActualCorrect) optClass += ' user-incorrect';
            }

            return (
              <div 
                key={key} 
                className={`option-item ${optClass}`}
                onClick={() => !isFullyAnswered && handleOptionToggle(key)}
              >
                <div className="option-label">{key}</div>
                <div className="option-content">{value}</div>
              </div>
            );
          })}
        </div>

        {(() => {
          const userAns = answers[currentIndex] || [];
          const safeCorrect = Array.isArray(currentQuestion?.correct) ? currentQuestion.correct : [];
          const isFullyAnswered = userAns.length > 0 && userAns.length === safeCorrect.length;
          const isFullyCorrect = isFullyAnswered && userAns.every(val => safeCorrect.includes(val));
          
          if (isFullyAnswered) {
            return (
              <div className={`immediate-feedback fade-in ${isFullyCorrect ? 'correct-card' : 'incorrect-card'}`}>
                <div className="feedback-header">
                  {isFullyCorrect ? '✅ Correct!' : '❌ Incorrect'}
                </div>
                {currentQuestion.explanation && (
                  <div className="explanation-box">
                    <strong>Explanation:</strong>
                    <p>{currentQuestion.explanation}</p>
                  </div>
                )}
              </div>
            );
          }
          return null;
        })()}
      </div>

      <div className="quiz-footer">
        <button 
          className="btn-outline" 
          disabled={currentIndex === 0}
          onClick={() => setCurrentIndex(prev => prev - 1)}
        >
          <ChevronLeft size={18} /> Previous
        </button>
        
        <div className="center-actions">
           <button className="btn-outline" onClick={() => setShowResults(true)}>Finish Test</button>
        </div>

        <button 
          className="btn-primary"
          onClick={() => {
            if (currentIndex < data.length - 1) {
              setCurrentIndex(prev => prev + 1);
            } else {
              setShowResults(true);
            }
          }}
        >
          {currentIndex === data.length - 1 ? 'Finish' : 'Next'} <ChevronRight size={18} />
        </button>
      </div>

      <style jsx>{`
        .quiz-layout {
          max-width: 900px;
          margin: 0 auto;
          padding: 40px 20px;
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .quiz-header {
          padding: 24px;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .quiz-info h3 {
          font-size: 1rem;
          font-weight: 600;
          margin-bottom: 4px;
        }

        .quiz-info p {
          font-size: 0.85rem;
          color: var(--text-secondary);
        }

        .timer-badge {
          display: flex;
          align-items: center;
          gap: 8px;
          background: #fdf2f2;
          color: #d32f2f;
          padding: 8px 12px;
          border-radius: 20px;
          font-weight: 700;
        }

        .question-container {
          padding: 32px;
        }

        .question-text {
          font-size: 1.25rem;
          font-weight: 600;
          margin-bottom: 32px;
          color: var(--text-main);
        }

        .options-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .option-item {
          display: flex;
          gap: 16px;
          padding: 16px;
          border: 1px solid var(--border);
          border-radius: 4px;
          cursor: pointer;
          transition: all 0.2s;
        }

        .option-item:hover {
          background: #f8f9fa;
        }

        .option-item.selected {
          border-color: var(--primary);
          background: #ebf3fc;
        }

        .option-label {
          width: 32px;
          height: 32px;
          background: #f3f2f1;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          font-weight: 600;
          font-size: 0.9rem;
          flex-shrink: 0;
        }

        .selected .option-label {
          background: var(--primary);
          color: white;
        }

        .option-content {
          font-size: 1rem;
          padding-top: 4px;
        }

        .quiz-footer {
          display: flex;
          justify-content: space-between;
          padding-top: 12px;
        }

        .quiz-footer button {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .option-item.actual-correct {
          background: rgba(16, 185, 129, 0.1) !important;
          border-color: #10b981 !important;
        }

        .option-item.actual-correct .option-label {
           background: #10b981 !important;
           color: white !important;
        }

        .option-item.user-incorrect {
          background: rgba(239, 68, 68, 0.1) !important;
          border-color: #ef4444 !important;
        }

        .option-item.user-incorrect .option-label {
           background: #ef4444 !important;
           color: white !important;
        }

        .immediate-feedback {
          margin-top: 24px;
          padding: 24px;
          border-radius: 8px;
          border-left: 4px solid var(--border);
          background: var(--bg-body);
        }

        .correct-card { 
          border-left-color: #10b981; 
          background: rgba(16, 185, 129, 0.05);
        }
        
        .incorrect-card { 
          border-left-color: #ef4444; 
          background: rgba(239, 68, 68, 0.05);
        }

        .feedback-header {
          font-weight: 700;
          font-size: 1.1rem;
          margin-bottom: 12px;
        }

        .explanation-box {
          background: rgba(0, 120, 212, 0.05);
          padding: 16px;
          border-radius: 8px;
          border-left: 3px solid var(--primary);
          font-size: 0.95rem;
          line-height: 1.5;
          color: var(--text-secondary);
        }

        .explanation-box strong {
          color: var(--primary);
          display: block;
          margin-bottom: 8px;
        }
      `}</style>
    </div>
  );
};

export default QuizView;
