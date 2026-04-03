import { useRecorder } from '../hooks/useRecorder';
import { useTranscription } from '../hooks/useTranscription';
import { useSummary } from '../hooks/useSummary';
import { db } from '../db';
import { useState } from 'react';
import AudioUploader from './AudioUploader';

const LANGUAGE_OPTIONS = [
  { value: 'zh-CN', label: '中文' },
  { value: 'en-US', label: 'English' },
  { value: 'ja-JP', label: '日本語' },
];

type RecordTab = 'record' | 'upload';

export default function Recorder() {
  const [tab, setTab] = useState<RecordTab>('record');
  const [language, setLanguage] = useState('zh-CN');
  const { state: recState, duration, start: startRec, stop: stopRec, reset: resetRec } = useRecorder();
  const { state: transState, transcript, start: startTrans, stop: stopTrans, reset: resetTrans } = useTranscription();
  const { state: summaryState, summary, error: summaryError, generateSummary, reset: resetSummary } = useSummary();
  const [saved, setSaved] = useState(false);
  const [currentRecordId, setCurrentRecordId] = useState<number | null>(null);
  const [showSummary, setShowSummary] = useState(false);

  const formatDuration = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };

  const handleStart = async () => {
    try {
      resetTrans();
      resetSummary();
      setSaved(false);
      setShowSummary(false);
      setCurrentRecordId(null);
      startTrans(language);
      await startRec();
    } catch (err) {
      alert('无法访问麦克风，请检查权限设置');
    }
  };

  const handleStop = async () => {
    stopTrans();
    const blob = await stopRec();
    const audioUrl = URL.createObjectURL(blob);

    const id = await db.records.add({
      audioBlob: blob,
      audioUrl,
      transcript,
      language,
      duration,
      createdAt: new Date(),
    });
    setSaved(true);
    setCurrentRecordId(typeof id === 'number' ? id : null);
  };

  const handleReset = () => {
    resetRec();
    resetTrans();
    resetSummary();
    setSaved(false);
    setShowSummary(false);
    setCurrentRecordId(null);
  };

  const handleGenerateSummary = async () => {
    if (!transcript || transcript.trim().length === 0) {
      alert('请先进行录音转写');
      return;
    }

    try {
      const result = await generateSummary(transcript);
      
      // Update the record with summary
      if (currentRecordId !== null) {
        await db.records.update(currentRecordId, { summary: result });
      }
      setShowSummary(true);
    } catch (err) {
      console.error('Failed to generate summary:', err);
    }
  };

  const handleCopySummary = async () => {
    if (!summary) return;
    try {
      await navigator.clipboard.writeText(summary);
      alert('摘要已复制到剪贴板');
    } catch {
      alert('复制失败，请手动复制');
    }
  };

  const isRecording = recState === 'recording';
  const hasTranscript = transcript && transcript.trim().length > 0;

  return (
    <div className="flex flex-col gap-6 p-6 max-w-md mx-auto">
      {/* Tab switcher */}
      <div className="flex justify-center gap-2">
        <button
          onClick={() => setTab('record')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            tab === 'record' 
              ? 'bg-blue-500 text-white' 
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
          }`}
        >
          🎙️ 录音转写
        </button>
        <button
          onClick={() => setTab('upload')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            tab === 'upload' 
              ? 'bg-blue-500 text-white' 
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
          }`}
        >
          📁 上传音频
        </button>
      </div>

      {tab === 'record' ? (
        <>
          {/* Language selector */}
          <div className="flex gap-2 justify-center">
            {LANGUAGE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => !isRecording && setLanguage(opt.value)}
                disabled={isRecording}
                className={`px-3 py-1 rounded-full text-sm transition-colors ${
                  language === opt.value
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
                } disabled:opacity-50`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Timer */}
          <div className="text-4xl font-mono font-bold text-gray-800 text-center dark:text-gray-100">
            {formatDuration(duration)}
          </div>

          {/* Record button */}
          <button
            onClick={isRecording ? handleStop : handleStart}
            className={`w-20 h-20 rounded-full flex items-center justify-center text-white text-2xl shadow-lg transition-transform hover:scale-105 active:scale-95 mx-auto ${
              isRecording ? 'bg-red-500 animate-pulse' : 'bg-blue-500'
            }`}
          >
            {isRecording ? '⏹' : '🎙'}
          </button>

          <p className="text-gray-500 text-sm text-center dark:text-gray-400">
            {isRecording ? '点击停止录音' : '点击开始录音'}
          </p>

          {/* Live transcript preview */}
          {(transState === 'listening' || transcript) && (
            <div className="w-full bg-gray-50 rounded-lg p-4 min-h-[80px] dark:bg-gray-800">
              <p className="text-sm text-gray-400 mb-1 dark:text-gray-500">实时转写</p>
              <p className="text-gray-800 whitespace-pre-wrap dark:text-gray-200">{transcript || '等待语音输入...'}</p>
            </div>
          )}

          {/* Summary button - only show after recording stopped with transcript */}
          {saved && hasTranscript && (
            <div className="flex flex-col gap-3">
              {summaryState === 'idle' && (
                <button
                  onClick={handleGenerateSummary}
                  className="w-full py-3 bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-lg font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                >
                  <span>🧠</span>
                  <span>生成 AI 摘要</span>
                </button>
              )}

              {summaryState === 'loading' && (
                <div className="flex items-center justify-center gap-2 py-3 bg-purple-100 text-purple-600 rounded-lg dark:bg-purple-900 dark:text-purple-300">
                  <span className="animate-spin">⏳</span>
                  <span>正在生成摘要...</span>
                </div>
              )}

              {summaryState === 'error' && (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2 text-red-600 bg-red-50 px-4 py-2 rounded-lg text-sm dark:text-red-400 dark:bg-red-900">
                    <span>⚠️</span>
                    <span>{summaryError || '生成摘要失败'}</span>
                  </div>
                  <button
                    onClick={handleGenerateSummary}
                    className="text-sm text-purple-600 hover:underline dark:text-purple-400"
                  >
                    重试
                  </button>
                </div>
              )}

              {(summaryState === 'success' || showSummary) && summary && (
                <div className="bg-gradient-to-br from-purple-50 to-blue-50 rounded-lg p-4 border border-purple-100 dark:from-purple-900/30 dark:to-blue-900/30 dark:border-purple-800">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium text-purple-700 dark:text-purple-400">🧠 AI 摘要</p>
                    <button
                      onClick={handleCopySummary}
                      className="text-xs text-purple-600 hover:text-purple-800 flex items-center gap-1 dark:text-purple-400"
                    >
                      📋 复制
                    </button>
                  </div>
                  <p className="text-gray-700 text-sm whitespace-pre-wrap dark:text-gray-300">{summary}</p>
                </div>
              )}
            </div>
          )}

          {/* Saved indicator */}
          {saved && (
            <div className="flex items-center justify-center gap-2 text-green-600 bg-green-50 px-4 py-2 rounded-full dark:text-green-400 dark:bg-green-900/30">
              ✅ 已保存到本地
            </div>
          )}

          {/* Reset */}
          {(recState === 'stopped' || transcript) && (
            <button
              onClick={handleReset}
              className="text-sm text-gray-400 hover:text-gray-600 underline mx-auto dark:text-gray-500 dark:hover:text-gray-300"
            >
              清除重录
            </button>
          )}
        </>
      ) : (
        <AudioUploader 
          language={language} 
          onTranscriptionComplete={(t, d) => {
            console.log('Upload complete:', { transcript: t, duration: d });
          }}
        />
      )}

      {/* Privacy note */}
      <p className="text-xs text-gray-400 text-center dark:text-gray-500">
        🔒 音频仅在本地处理，仅转写文本上传用于 AI 摘要
      </p>
    </div>
  );
}
