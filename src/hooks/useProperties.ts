import { useCallback, useEffect, useRef, useState } from 'react';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import { queryPublishedProperties } from '../services/propertyService.ts';
import type { Property, PropertyFilterState, PropertySortOption } from '../types/index.ts';

export interface UsePropertiesOptions {
  filters: PropertyFilterState;
  sortBy: PropertySortOption;
  pageSize?: number;
  enabled?: boolean;
}

export interface UsePropertiesResult {
  properties: Property[];
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
  hasMore: boolean;
  loadMore: () => Promise<void>;
  refresh: () => Promise<void>;
}

/**
 * Paginated Firestore property discovery hook.
 * Queries only published listings using server-side filters and cursor pagination.
 */
export function useProperties({
  filters,
  sortBy,
  pageSize = 12,
  enabled = true,
}: UsePropertiesOptions): UsePropertiesResult {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState<boolean>(enabled);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const cursorRef = useRef<QueryDocumentSnapshot<DocumentData> | null>(null);
  const requestSeqRef = useRef(0);

  const filterKey = JSON.stringify(filters);

  const fetchFirstPage = useCallback(async () => {
    if (!enabled) return;
    const seq = ++requestSeqRef.current;
    setLoading(true);
    setError(null);
    cursorRef.current = null;

    try {
      const parsedFilters = JSON.parse(filterKey) as PropertyFilterState;
      const result = await queryPublishedProperties({
        filters: parsedFilters,
        sortBy,
        pageSize,
        cursor: null,
      });

      if (seq !== requestSeqRef.current) return;
      setProperties(result.items);
      cursorRef.current = result.lastCursor;
      setHasMore(result.hasMore);
    } catch (err) {
      if (seq !== requestSeqRef.current) return;
      const code = (err as { code?: string })?.code ?? '';
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      if (code === 'permission-denied' || msg.includes('missing or insufficient permissions')) {
        console.warn(
          'Published properties awaiting Firestore security rules deployment for project gulihar-estates.'
        );
        setProperties([]);
        setHasMore(false);
        setError(null);
      } else {
        console.warn('Error loading published properties:', err);
        setError('Unable to load property listings right now. Please try again shortly.');
        setProperties([]);
        setHasMore(false);
      }
    } finally {
      if (seq === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, [enabled, filterKey, pageSize, sortBy]);

  useEffect(() => {
    void fetchFirstPage();
  }, [fetchFirstPage]);

  const loadMore = useCallback(async () => {
    if (!enabled || !hasMore || loadingMore || !cursorRef.current) return;
    setLoadingMore(true);
    setError(null);

    try {
      const parsedFilters = JSON.parse(filterKey) as PropertyFilterState;
      const result = await queryPublishedProperties({
        filters: parsedFilters,
        sortBy,
        pageSize,
        cursor: cursorRef.current,
      });

      setProperties((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        const merged = [...prev];
        for (const item of result.items) {
          if (!seen.has(item.id)) merged.push(item);
        }
        return merged;
      });
      cursorRef.current = result.lastCursor;
      setHasMore(result.hasMore);
    } catch (err) {
      console.error('Error loading more properties:', err);
      setError('Unable to load additional properties right now.');
    } finally {
      setLoadingMore(false);
    }
  }, [enabled, filterKey, hasMore, loadingMore, pageSize, sortBy]);

  return {
    properties,
    loading,
    loadingMore,
    error,
    hasMore,
    loadMore,
    refresh: fetchFirstPage,
  };
}
