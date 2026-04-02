/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useRef, useCallback } from 'react';

export type TranscriptionState = 'idle' | 'listening' | 'done';

export function useTranscription() {
  const [state, setState] = useState<TranscriptionState>('idle');
  const [transcript, setTranscript] = useState('');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);

  const start = useCallback((language: string = 'zh-CN') => {
    const SpeechRecognitionAPI = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) {
      throw new Error('Speech Recognition API not supported in this browser');
    }

    const recognition = new SpeechRecognitionAPI();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = language;

    let finalTranscript = '';

    recognition.onstart = () => setState('listening');

    recognition.onresult = (event: any) => {
      let interimTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalTranscript += result[0].transcript;
        } else {
          interimTranscript += result[0].transcript;
        }
      }
      setTranscript(finalTranscript + interimTranscript);
    };

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      setState('idle');
    };

    recognition.onend = () => setState('done');

    recognition.start();
    recognitionRef.current = recognition;
    return recognition;
  }, []);

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
    setState('done');
  }, []);

  const reset = useCallback(() => {
    recognitionRef.current = null;
    setTranscript('');
    setState('idle');
  }, []);

  return { state, transcript, start, stop, reset };
}
