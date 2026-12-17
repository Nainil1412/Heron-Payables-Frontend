import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../api/client';
export function useData(path: string) {
  const [data, setData] = useState<any>(null),
    [error, setError] = useState(''),
    [loading, setLoading] = useState(true);
  const resource = useRef(path.split('?')[0]);
  const generation = useRef(0);
  const load = useCallback(async () => {
    const current = ++generation.current;
    setLoading(true);
    try {
      const result = await api(path);
      if (current === generation.current) {
        setData(result);
        setError('');
      }
    } catch (e: any) {
      if (current === generation.current) setError(e.message);
    } finally {
      if (current === generation.current) setLoading(false);
    }
  }, [path]);
  useEffect(() => {
    const nextResource = path.split('?')[0];
    if (resource.current !== nextResource) setData(null);
    resource.current = nextResource;
    setError('');
    load();
    return () => {
      generation.current++;
    };
  }, [load]);
  return { data, error, load, loading };
}
