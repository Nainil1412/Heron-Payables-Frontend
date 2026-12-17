import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../api/client';
export function useData(path: string) {
  const [data, setData] = useState<any>(null),
    [error, setError] = useState('');
  const generation = useRef(0);
  const load = useCallback(async () => {
    const current = ++generation.current;
    try {
      const result = await api(path);
      if (current === generation.current) {
        setData(result);
        setError('');
      }
    } catch (e: any) {
      if (current === generation.current) setError(e.message);
    }
  }, [path]);
  useEffect(() => {
    setData(null);
    load();
    return () => {
      generation.current++;
    };
  }, [load]);
  return { data, error, load };
}
