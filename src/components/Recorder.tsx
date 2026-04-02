import { useRecorder } from '../hooks/useRecorder';
import { useTranscription } from '../hooks/useTranscription';
import { db } from '../db';
import { useState } from 'react';

const LANGUAGE_OPTIONS = [
  { value: 'zh-CN', label: '中文' },
  { value: 'en-US', label: 'English' },
  { value: 'ja-JP', label: '日本語' },
];

export default function Recorder() {
  const [language, setLanguage] = useState('zh-CN');
  const { state: recState, duration, start: startRec, stop: stopRec, reset: resetRec } = useRecorder();
  const { state: transState, transcript, start: startTrans, stop: stopTrans, reset: resetTrans } = useTranscription();
  const [saved, setSaved] = useState(false);

  const formatDuration = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };

  const handleStart = async () => {
    try {
      resetTrans();
      setSaved(false);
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

    await db.records.add({
      audioBlob: blob,
      audioUrl,
      transcript,
      language,
      duration,
      createdAt: new Date(),
    });
    setSaved(true);
  };

  const handleReset = () => {
    resetRec();
    resetTrans();
    setSaved(false);
  };

  const isRecording = recState === 'recording';

  return (
    <div className="flex flex-col items-center gap-6 p-6 max-w-md mx-auto">
      {/* Language selector */}
      <div className="flex gap-2">
        {LANGUAGE_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            onClick={() => !isRecording && setLanguage(opt.value)}
            disabled={isRecording}
            className={`px-3 py-1 rounded-full text-sm transition-colors ${
              language === opt.value
                ? 'bg-blue-500 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            } disabled:opacity-50`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Timer */}
      <div className="text-4xl font-mono font-bold text-gray-800">
        {formatDuration(duration)}
      </div>

      {/* Record button */}
      <button
        onClick={isRecording ? handleStop : handleStart}
        className={`w-20 h-20 rounded-full flex items-center justify-center text-white text-2xl shadow-lg transition-transform hover:scale-105 active:scale-95 ${
          isRecording ? 'bg-red-500 animate-pulse' : 'bg-blue-500'
        }`}
      >
        {isRecording ? '⏹' : '🎙'}
      </button>

      <p className="text-gray-500 text-sm">
        {isRecording ? '点击停止录音' : '点击开始录音'}
      </p>

      {/* Live transcript preview */}
      {(transState === 'listening' || transcript) && (
        <div className="w-full bg-gray-50 rounded-lg p-4 min-h-[80px]">
          <p className="text-sm text-gray-400 mb-1">实时转写</p>
          <p className="text-gray-800 whitespace-pre-wrap">{transcript || '等待语音输入...'}</p>
        </div>
      )}

      {/* Saved indicator */}
      {saved && (
        <div className="flex items-center gap-2 text-green-600 bg-green-50 px-4 py-2 rounded-full">
          ✅ 已保存到本地
        </div>
      )}

      {/* Reset */}
      {(recState === 'stopped' || transcript) && (
        <button
          onClick={handleReset}
          className="text-sm text-gray-400 hover:text-gray-600 underline"
        >
          清除重录
        </button>
      )}
    </div>
  );
}
