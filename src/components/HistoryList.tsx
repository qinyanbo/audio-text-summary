import { useState, useEffect } from 'react';
import { db, type AudioRecord } from '../db';
import { useSummary } from '../hooks/useSummary';

export default function HistoryList() {
  const [records, setRecords] = useState<AudioRecord[]>([]);
  const { generateSummary, reset: resetSummary } = useSummary();
  const [generatingId, setGeneratingId] = useState<number | null>(null);

  const loadRecords = async () => {
    const all = await db.records.orderBy('createdAt').reverse().toArray();
    setRecords(all);
  };

  useEffect(() => {
    loadRecords();
    const handleFocus = () => loadRecords();
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, []);

  const handleDelete = async (id?: number) => {
    if (id === undefined) return;
    await db.records.delete(id);
    loadRecords();
  };

  const handleClearAll = async () => {
    if (!confirm('确定要清空所有历史记录吗？')) return;
    await db.records.clear();
    loadRecords();
  };

  const handleGenerateSummary = async (record: AudioRecord) => {
    if (!record.transcript || record.transcript.trim().length === 0) {
      alert('该记录没有转写文本，无法生成摘要');
      return;
    }

    if (!record.id) return;

    setGeneratingId(record.id);
    resetSummary();

    try {
      const summary = await generateSummary(record.transcript);
      await db.records.update(record.id, { summary });
      loadRecords();
    } catch (err) {
      console.error('Failed to generate summary:', err);
      alert('生成摘要失败，请稍后重试');
    } finally {
      setGeneratingId(null);
    }
  };

  const handleCopySummary = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      alert('已复制到剪贴板');
    } catch {
      alert('复制失败');
    }
  };

  const formatDate = (d: Date) => {
    return new Intl.DateTimeFormat('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  };

  const formatDuration = (s?: number) => {
    if (!s) return '--:--';
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };

  if (records.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-gray-400">
        <span className="text-4xl mb-2">📭</span>
        <p>暂无历史记录</p>
      </div>
    );
  }

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold text-gray-700">历史记录 ({records.length})</h2>
        <button
          onClick={handleClearAll}
          className="text-sm text-red-500 hover:text-red-600 hover:underline"
        >
          清空全部
        </button>
      </div>

      <div className="flex flex-col gap-3">
        {records.map((record) => (
          <details key={record.id} className="bg-white rounded-xl shadow-sm border p-4 group">
            <summary className="cursor-pointer list-none flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium text-gray-800">
                    {formatDate(record.createdAt)}
                  </span>
                  <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                    {record.language}
                  </span>
                  <span className="text-xs text-gray-400">
                    ⏱ {formatDuration(record.duration)}
                  </span>
                </div>
                <p className="text-gray-600 text-sm mt-1 line-clamp-2">
                  {record.transcript || '(无转写)'}
                </p>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleDelete(record.id);
                }}
                className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-600 text-sm shrink-0"
              >
                删除
              </button>
            </summary>

            {record.transcript && (
              <div className="mt-3 pt-3 border-t">
                <p className="text-xs text-gray-400 mb-1">转写内容</p>
                <p className="text-gray-700 text-sm whitespace-pre-wrap">{record.transcript}</p>
              </div>
            )}

            {record.summary ? (
              <div className="mt-3 pt-3 border-t">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs text-purple-600 font-medium">🧠 AI 摘要</p>
                  <button
                    onClick={() => handleCopySummary(record.summary!)}
                    className="text-xs text-purple-600 hover:text-purple-800"
                  >
                    📋 复制
                  </button>
                </div>
                <p className="text-gray-700 text-sm whitespace-pre-wrap">{record.summary}</p>
              </div>
            ) : record.transcript && record.id ? (
              <div className="mt-3 pt-3 border-t">
                <button
                  onClick={() => handleGenerateSummary(record)}
                  disabled={generatingId === record.id}
                  className={`text-sm px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1 ${
                    generatingId === record.id
                      ? 'bg-purple-100 text-purple-400 cursor-not-allowed'
                      : 'bg-purple-500 text-white hover:bg-purple-600'
                  }`}
                >
                  {generatingId === record.id ? (
                    <>
                      <span className="animate-spin">⏳</span>
                      <span>生成中...</span>
                    </>
                  ) : (
                    <>
                      <span>🧠</span>
                      <span>生成摘要</span>
                    </>
                  )}
                </button>
              </div>
            ) : null}
          </details>
        ))}
      </div>
    </div>
  );
}
