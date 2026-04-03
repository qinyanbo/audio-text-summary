import { useState, useEffect } from 'react';
import Recorder from './components/Recorder';
import HistoryList from './components/HistoryList';

type Tab = 'record' | 'history';

// Re-export for convenience
export type { AudioRecord } from './db';

function App() {
  const [tab, setTab] = useState<Tab>('record');
  const [darkMode, setDarkMode] = useState(() => {
    // Check system preference or localStorage
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('darkMode');
      if (stored !== null) {
        return stored === 'true';
      }
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  // Apply dark mode class to html element
  useEffect(() => {
    const html = document.documentElement;
    if (darkMode) {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
    localStorage.setItem('darkMode', String(darkMode));
  }, [darkMode]);

  // Listen for system theme changes
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => {
      // Only auto-switch if user hasn't manually set a preference
      const stored = localStorage.getItem('darkMode');
      if (stored === null) {
        setDarkMode(e.matches);
      }
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const toggleDarkMode = () => {
    setDarkMode((prev) => !prev);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-10 dark:bg-gray-800">
        <div className="max-w-2xl mx-auto px-4">
          <div className="flex items-center justify-between h-14">
            <h1 className="text-lg font-bold text-gray-800 dark:text-gray-100">🎙️ VoiceMemo Summary</h1>
            <div className="flex items-center gap-2">
              <nav className="flex gap-1">
                {[
                  { key: 'record', label: '录音' },
                  { key: 'history', label: '历史' },
                ].map((t) => (
                  <button
                    key={t.key}
                    onClick={() => setTab(t.key as Tab)}
                    className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                      tab === t.key
                        ? 'bg-blue-500 text-white'
                        : 'text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </nav>
              {/* Dark mode toggle */}
              <button
                onClick={toggleDarkMode}
                className="p-2 rounded-full text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700 transition-colors"
                title={darkMode ? '切换到浅色模式' : '切换到深色模式'}
              >
                {darkMode ? '☀️' : '🌙'}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="pb-8">
        {tab === 'record' ? <Recorder /> : <HistoryList />}
      </main>

      {/* Footer note */}
      <footer className="text-center text-xs text-gray-400 py-4 dark:text-gray-500">
        🔒 音频仅在本地处理，永不上传
      </footer>
    </div>
  );
}

export default App;
