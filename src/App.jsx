import React, { useState, useEffect } from 'react';
import { Moon, Sun } from 'lucide-react';
import SetupView from './components/SetupView';
import QuizView from './components/QuizView';
import './index.css';

function App() {
  const [view, setView] = useState('setup'); // 'setup' or 'quiz'
  const [quizData, setQuizData] = useState([]);
  const [timerMinutes, setTimerMinutes] = useState(40);
  const [isDarkMode, setIsDarkMode] = useState(
    () => localStorage.getItem('pg_dark_mode') === 'true'
  );

  useEffect(() => {
    localStorage.setItem('pg_dark_mode', isDarkMode);
    if (isDarkMode) {
      document.body.classList.add('dark');
    } else {
      document.body.classList.remove('dark');
    }
  }, [isDarkMode]);

  const startQuiz = (data, minutes) => {
    setQuizData(data);
    setTimerMinutes(minutes);
    setView('quiz');
  };

  const endQuiz = () => {
    setView('setup');
  };

  return (
    <div className="app-container">
      <button 
        className="theme-toggle"
        onClick={() => setIsDarkMode(!isDarkMode)}
        title="Toggle Dark Mode"
      >
        {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
      </button>

      {view === 'setup' ? (
        <SetupView onStart={startQuiz} />
      ) : (
        <QuizView data={quizData} timer={timerMinutes} onEnd={endQuiz} />
      )}
      <style jsx>{`
         .theme-toggle {
           position: fixed;
           top: 20px;
           right: 20px;
           z-index: 1000;
           background: var(--bg-card);
           color: var(--text-main);
           border: 1px solid var(--border);
           border-radius: 50%;
           width: 40px;
           height: 40px;
           display: flex;
           align-items: center;
           justify-content: center;
           cursor: pointer;
           box-shadow: var(--shadow);
           transition: all 0.2s;
         }
         .theme-toggle:hover {
           background: var(--bg-app);
           transform: scale(1.05);
         }
      `}</style>
    </div>
  );
}

export default App;
