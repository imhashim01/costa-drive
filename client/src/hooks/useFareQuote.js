import { useEffect, useState } from 'react';
import { publicApi } from '../services/publicApi.js';

/** Debounced server-side fare quote. Prices are never computed in the browser. */
export function useFareQuote(input, { enabled = true, delay = 450 } = {}) {
  const [state, setState] = useState({ pricing: null, loading: false });
  const key = JSON.stringify(input);

  useEffect(() => {
    const data = JSON.parse(key);
    if (!enabled || !data.pickup || !data.destination || data.pickup.trim().length < 2 || data.destination.trim().length < 2) {
      setState({ pricing: null, loading: false });
      return undefined;
    }
    const ctrl = new AbortController();
    setState((s) => ({ ...s, loading: true }));
    const timer = setTimeout(() => {
      publicApi
        .quote(data, ctrl.signal)
        .then((pricing) => setState({ pricing, loading: false }))
        .catch((err) => {
          if (err?.code === 'ERR_CANCELED') return;
          setState({ pricing: { type: 'quote', amount: null }, loading: false });
        });
    }, delay);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [key, enabled, delay]);

  return state;
}
