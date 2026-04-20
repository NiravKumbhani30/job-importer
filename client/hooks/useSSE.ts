'use client';

import { useEffect, useRef, useCallback } from 'react';
import { ImportProgressEvent } from '../lib/types';

type SSEHandler = (event: ImportProgressEvent) => void;

export function useSSE(onProgress: SSEHandler): void {
  const handlerRef = useRef(onProgress);
  handlerRef.current = onProgress;

  const connectSSE = useCallback(() => {
    const raw = (
      process.env.NEXT_PUBLIC_API_ORIGIN ?? process.env.NEXT_PUBLIC_API_URL
    )?.trim();
    const origin = raw ? raw.replace(/\/$/, '') : '';
    const url = origin ? `${origin}/api/sse` : '/api/sse';
    const evtSource = new EventSource(url);

    evtSource.onmessage = (e: MessageEvent) => {
      try {
        const event: ImportProgressEvent = JSON.parse(e.data as string);
        handlerRef.current(event);
      } catch {
        /* ignore */
      }
    };

    evtSource.onerror = () => {
      evtSource.close();
      setTimeout(connectSSE, 1000);
    };

    return evtSource;
  }, []);

  useEffect(() => {
    const evtSource = connectSSE();
    return () => {
      evtSource.close();
    };
  }, [connectSSE]);
}
