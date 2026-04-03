import { useState } from 'react';
import Recorder from './components/Recorder';
import HistoryList from './components/HistoryList';

type Tab = 'record' | 'history';

// Re-export for convenience
export type { AudioRecord } from './db';

function App() {
  const [tab, setTab] = useState<Tab>('record');

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4">
          <div className="flex items-center justify-between h-14">
            <h1 className="text-lg font-bold text-gray-800">🎙️ VoiceMemo Summary</h1>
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
                      : 'text-gray-500 hover:bg-gray-100'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </nav>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="pb-8">
        {tab === 'record' ? <Recorder /> : <HistoryList />}
      </main>

      {/* Footer note */}
      <footer className="text-center text-xs text-gray-400 py-4">
        🔒 音频仅在本地处理，永不上传
      </footer>
    </div>
  );
}

export default App;
