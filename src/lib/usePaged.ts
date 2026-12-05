import { useCallback, useEffect, useRef, useState } from 'react';
import { withCursor } from '../api/client';

// Loads a cursor-paged list ("next" → ?cursor=). `first` keeps the first page's other fields.
export function usePaged<T, P extends { items: T[]; next?: string }>(path: string, fetcher: (p: string) => Promise<P>) {
  const [items, setItems] = useState<T[]>([]);
  const [first, setFirst] = useState<P | null>(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const next = useRef<string | undefined>(undefined);
  const loadingMore = useRef(false);

  const reload = useCallback(async () => {
    setRefreshing(true);
    setError('');
    try {
      const page = await fetcher(path);
      next.current = page.next;
      setFirst(page);
      setItems(page.items);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setRefreshing(false);
    }
  }, [path, fetcher]);

  const loadMore = useCallback(async () => {
    if (!next.current || loadingMore.current) return;
    loadingMore.current = true;
    try {
      const page = await fetcher(withCursor(path, next.current));
      next.current = page.next;
      setItems((xs) => [...xs, ...page.items]);
    } catch (e: any) {
      setError(e.message);
    } finally {
      loadingMore.current = false;
    }
  }, [path, fetcher]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { items, setItems, first, error, refreshing, reload, loadMore, loaded: first !== null };
}
