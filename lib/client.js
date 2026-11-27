'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

export async function api(url, opts = {}) {
  const res = await fetch(url, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && typeof window !== 'undefined') window.location.href = '/login';
  if (!res.ok) throw Object.assign(new Error(data.error || 'Request failed'), { data });
  return data;
}

// Fetches `url` and re-fetches every `interval` ms while the tab is visible.
export function usePoll(url, interval = 15000) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const urlRef = useRef(url);
  urlRef.current = url;

  const load = useCallback(async () => {
    if (!urlRef.current) return;
    try {
      const d = await api(urlRef.current);
      if (urlRef.current === url) setData(d);
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }, [url]);

  useEffect(() => {
    setData(null);
    load();
    if (!interval) return;
    const id = setInterval(() => document.visibilityState === 'visible' && load(), interval);
    return () => clearInterval(id);
  }, [load, interval]);

  return { data, error, reload: load };
}

export function toast(message, kind = 'info') {
  window.dispatchEvent(new CustomEvent('bp-toast', { detail: { message, kind } }));
}
