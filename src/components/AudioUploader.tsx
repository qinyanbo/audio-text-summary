import { useState, useRef, useCallback } from 'react';
import { db } from '../db';

interface AudioUploaderProps {
  language: string;
  onTranscriptionComplete?: (transcript: string, duration?: number) => void;
}

type UploadState = 'idle' | 'uploading' | 'transcribing' | 'done' | 'error';

const ACCEPTED_TYPES = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/m4a', 'audio/webm', 'audio/ogg'];
const ACCEPTED_EXTS = ['.mp3', '.wav', '.m4a', '.webm', '.ogg'];

export default function AudioUploader({ language, onTranscriptionComplete }: AudioUploaderProps) {
  const [state, setState] = useState<UploadState>('idle');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [duration, setDuration] = useState<number>(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getAudioDuration = (file: File): Promise<number> => {
    return new Promise((resolve, reject) => {
      const audio = new Audio();
      audio.preload = 'metadata';
      audio.onloadedmetadata = () => {
        resolve(audio.duration);
        URL.revokeObjectURL(audio.src);
      };
      audio.onerror = () => {
        URL.revokeObjectURL(audio.src);
        reject(new Error('无法读取音频时长'));
      };
      audio.src = URL.createObjectURL(file);
    });
  };

  const handleFileSelect = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!ACCEPTED_TYPES.includes(file.type) && !ACCEPTED_EXTS.includes(ext)) {
      setError('不支持的音频格式，请上传 mp3、wav、m4a、webm 或 ogg 格式');
      setState('error');
      return;
    }

    setState('uploading');
    setError('');
    setProgress(0);

    try {
      // Get duration
      setProgress(20);
      const dur = await getAudioDuration(file);
      setDuration(dur);
      
      // Simulate processing
      setState('transcribing');
      setProgress(50);
      await new Promise(r => setTimeout(r, 500));
      setProgress(80);
      
      // Create audio URL for playback
      const audioUrl = URL.createObjectURL(file);
      
      // Save record (transcription will need to be done via recording for now)
      await db.records.add({
        audioBlob: file,
        audioUrl,
        transcript: '[音频已上传，可播放收听。文件转写需要云端处理，将在后续版本支持。]',
        language,
        duration: dur,
        createdAt: new Date(),
      });

      setProgress(100);
      setState('done');
      
      if (onTranscriptionComplete) {
        onTranscriptionComplete('', dur);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '处理音频文件时出错');
      setState('error');
    }

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [language, onTranscriptionComplete]);

  const handleReset = () => {
    setState('idle');
    setProgress(0);
    setError('');
    setDuration(0);
  };

  const formatDuration = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };

  return (
    <div className="flex flex-col items-center gap-4 p-6 bg-white rounded-xl shadow-sm border dark:bg-gray-800 dark:border-gray-700">
      <div className="text-center">
        <h3 className="text-lg font-semibold text-gray-700 mb-1 dark:text-gray-200">📁 上传音频文件</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400">支持 mp3、wav、m4a、webm、ogg 格式</p>
      </div>

      {state === 'idle' && (
        <label className="cursor-pointer">
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,.mp3,.wav,.m4a,.webm,.ogg"
            onChange={handleFileSelect}
            className="hidden"
          />
          <div className="flex items-center justify-center gap-2 px-6 py-3 bg-blue-500 text-white rounded-full hover:bg-blue-600 transition-colors">
            <span>📤</span>
            <span>选择音频文件</span>
          </div>
        </label>
      )}

      {(state === 'uploading' || state === 'transcribing') && (
        <div className="w-full max-w-xs">
          <div className="flex justify-between text-sm text-gray-600 mb-1 dark:text-gray-400">
            <span>{state === 'uploading' ? '上传中...' : '处理中...'}</span>
            <span>{progress}%</span>
          </div>
          <div className="h-2 bg-gray-200 rounded-full overflow-hidden dark:bg-gray-700">
            <div 
              className="h-full bg-blue-500 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {state === 'done' && duration > 0 && (
        <div className="w-full text-center">
          <div className="text-2xl font-mono font-bold text-gray-800 mb-2 dark:text-gray-100">
            ⏱ {formatDuration(duration)}
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400">音频已保存到历史记录</p>
        </div>
      )}

      {state === 'error' && (
        <div className="w-full">
          <div className="flex items-center gap-2 text-red-600 bg-red-50 px-4 py-2 rounded-lg mb-3 dark:text-red-400 dark:bg-red-900/30">
            <span>⚠️</span>
            <span className="text-sm">{error}</span>
          </div>
          <button
            onClick={handleReset}
            className="text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
          >
            重新上传
          </button>
        </div>
      )}

      <p className="text-xs text-gray-400 text-center dark:text-gray-500">
        💡 提示：文件转写需要云端处理，录音转写效果更佳
      </p>
    </div>
  );
}
