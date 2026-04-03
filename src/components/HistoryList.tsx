import { useState, useEffect, useMemo } from 'react';
import { db, type AudioRecord } from '../db';
import { useSummary } from '../hooks/useSummary';

export default function HistoryList() {
  const [records, setRecords] = useState<AudioRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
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

  // Filter records based on search query
  const filteredRecords = useMemo(() => {
    if (!searchQuery.trim()) return records;
    
    const query = searchQuery.toLowerCase().trim();
    return records.filter((record) => {
      const transcriptMatch = record.transcript?.toLowerCase().includes(query);
      const summaryMatch = record.summary?.toLowerCase().includes(query);
      const langMatch = record.language.toLowerCase().includes(query);
      return transcriptMatch || summaryMatch || langMatch;
    });
  }, [records, searchQuery]);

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

  const handleExportTxt = (record: AudioRecord) => {
    const content = generateExportContent(record, 'txt');
    downloadFile(content, generateFilename(record, 'txt'), 'text/plain');
  };

  const handleExportMarkdown = (record: AudioRecord) => {
    const content = generateExportContent(record, 'md');
    downloadFile(content, generateFilename(record, 'md'), 'text/markdown');
  };

  const generateExportContent = (record: AudioRecord, format: 'txt' | 'md'): string => {
    const date = new Intl.DateTimeFormat('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(record.createdAt);

    const duration = record.duration 
      ? `${Math.floor(record.duration / 60).toString().padStart(2, '0')}:${(record.duration % 60).toString().padStart(2, '0')}`
      : '--:--';

    if (format === 'md') {
      return `# 语音备忘录摘要

- **日期**: ${date}
- **语言**: ${record.language}
- **时长**: ${duration}

## 转写内容

${record.transcript || '(无)'}

${record.summary ? `## AI 摘要

${record.summary}` : ''}

---
导出时间: ${new Intl.DateTimeFormat('zh-CN').format(new Date())}
`;
    }

    // TXT format
    return `语音备忘录摘要
==================

日期: ${date}
语言: ${record.language}
时长: ${duration}

转写内容:
-----------
${record.transcript || '(无)'}

${record.summary ? `AI 摘要:
-----------
${record.summary}` : ''}

---
导出时间: ${new Intl.DateTimeFormat('zh-CN').format(new Date())}
`;
  };

  const generateFilename = (record: AudioRecord, format: 'txt' | 'md'): string => {
    const dateStr = new Intl.DateTimeFormat('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(record.createdAt).replace(/[/:]/g, '-').replace(/\s/g, '_');
    return `voicememo_${dateStr}.${format}`;
  };

  const downloadFile = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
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
      <div className="flex flex-col items-center justify-center py-16 text-gray-400 dark:text-gray-500">
        <span className="text-4xl mb-2">📭</span>
        <p>暂无历史记录</p>
      </div>
    );
  }

  return (
    <div className="p-4 max-w-2xl mx-auto">
      {/* Search and header */}
      <div className="flex flex-col gap-3 mb-4">
        <div className="flex justify-between items-center">
          <h2 className="text-lg font-semibold text-gray-700 dark:text-gray-200">
            历史记录 ({filteredRecords.length}/{records.length})
          </h2>
          <button
            onClick={handleClearAll}
            className="text-sm text-red-500 hover:text-red-600 hover:underline dark:text-red-400"
          >
            清空全部
          </button>
        </div>
        
        {/* Search input */}
        <div className="relative">
          <input
            type="text"
            placeholder="搜索转写内容或摘要..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-4 py-2 pl-10 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-200 dark:placeholder-gray-500"
          />
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Empty search results */}
      {filteredRecords.length === 0 && searchQuery && (
        <div className="flex flex-col items-center justify-center py-12 text-gray-400 dark:text-gray-500">
          <span className="text-3xl mb-2">🔍</span>
          <p>没有找到匹配的历史记录</p>
          <button
            onClick={() => setSearchQuery('')}
            className="mt-2 text-sm text-blue-500 hover:underline"
          >
            清除搜索
          </button>
        </div>
      )}

      {/* Records list */}
      <div className="flex flex-col gap-3">
        {filteredRecords.map((record) => (
          <details key={record.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 group dark:bg-gray-800 dark:border-gray-700">
            <summary className="cursor-pointer list-none flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
                    {formatDate(record.createdAt)}
                  </span>
                  <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full dark:bg-blue-900 dark:text-blue-300">
                    {record.language}
                  </span>
                  <span className="text-xs text-gray-400 dark:text-gray-500">
                    ⏱ {formatDuration(record.duration)}
                  </span>
                </div>
                <p className="text-gray-600 text-sm mt-1 line-clamp-2 dark:text-gray-400">
                  {record.transcript || '(无转写)'}
                </p>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleDelete(record.id);
                }}
                className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-600 text-sm shrink-0 dark:text-red-500"
              >
                删除
              </button>
            </summary>

            {record.transcript && (
              <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
                <p className="text-xs text-gray-400 mb-1 dark:text-gray-500">转写内容</p>
                <p className="text-gray-700 text-sm whitespace-pre-wrap dark:text-gray-300">{record.transcript}</p>
              </div>
            )}

            {record.summary ? (
              <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs text-purple-600 font-medium dark:text-purple-400">🧠 AI 摘要</p>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleCopySummary(record.summary!)}
                      className="text-xs text-purple-600 hover:text-purple-800 dark:text-purple-400"
                    >
                      📋 复制
                    </button>
                    <button
                      onClick={() => handleExportTxt(record)}
                      className="text-xs text-purple-600 hover:text-purple-800 dark:text-purple-400"
                    >
                      📄 TXT
                    </button>
                    <button
                      onClick={() => handleExportMarkdown(record)}
                      className="text-xs text-purple-600 hover:text-purple-800 dark:text-purple-400"
                    >
                      📝 MD
                    </button>
                  </div>
                </div>
                <p className="text-gray-700 text-sm whitespace-pre-wrap dark:text-gray-300">{record.summary}</p>
              </div>
            ) : record.transcript && record.id ? (
              <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
                <button
                  onClick={() => handleGenerateSummary(record)}
                  disabled={generatingId === record.id}
                  className={`text-sm px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1 ${
                    generatingId === record.id
                      ? 'bg-purple-100 text-purple-400 cursor-not-allowed dark:bg-purple-900 dark:text-purple-300'
                      : 'bg-purple-500 text-white hover:bg-purple-600 dark:bg-purple-600 dark:hover:bg-purple-700'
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
