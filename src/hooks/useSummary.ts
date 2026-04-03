import { useState, useCallback } from 'react';

export type SummaryState = 'idle' | 'loading' | 'success' | 'error';

export function useSummary() {
  const [state, setState] = useState<SummaryState>('idle');
  const [summary, setSummary] = useState('');
  const [error, setError] = useState('');

  const generateSummary = useCallback(async (text: string): Promise<string> => {
    if (!text || text.trim().length === 0) {
      throw new Error('转写文本不能为空');
    }

    setState('loading');
    setError('');

    try {
      const response = await fetch('/api/summary', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text: text.trim() }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: '请求失败' }));
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.summary) {
        throw new Error('摘要生成失败，请重试');
      }

      setSummary(data.summary);
      setState('success');
      return data.summary;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '生成摘要时出错';
      setError(errorMessage);
      setState('error');
      throw err;
    }
  }, []);

  const reset = useCallback(() => {
    setState('idle');
    setSummary('');
    setError('');
  }, []);

  return { state, summary, error, generateSummary, reset };
}
