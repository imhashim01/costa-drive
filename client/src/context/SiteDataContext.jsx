import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { publicApi } from '../services/publicApi.js';
import { toApiError } from '../services/api.js';

const SiteDataContext = createContext(null);

// Loads the public, admin-managed content once per visit. Each part fails independently,
// so a missing section never blanks the whole site.
export function SiteDataProvider({ children }) {
  const [state, setState] = useState({ loading: true, settings: null, services: [], vehicles: [], pricing: null, testimonials: [], reviews: { average: null, count: 0 }, errors: {} });

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true }));
    // One request for everything (cached by the CDN). If it fails, fall back to the separate
    // endpoints so one broken part never blanks the whole site.
    try {
      const site = await publicApi.site();
      setState((s) => ({ ...s, ...site, loading: false, errors: {} }));
      return;
    } catch {
      /* fall through */
    }
    const parts = {
      settings: publicApi.settings,
      services: publicApi.services,
      vehicles: publicApi.vehicles,
      pricing: publicApi.pricing,
      testimonials: publicApi.testimonials,
    };
    const results = await Promise.allSettled(Object.values(parts).map((fn) => fn()));
    const next = { loading: false, errors: {} };
    Object.keys(parts).forEach((key, i) => {
      if (results[i].status === 'fulfilled') next[key] = results[i].value;
      else next.errors[key] = toApiError(results[i].reason).message;
    });
    setState((s) => ({ ...s, ...next }));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const value = useMemo(() => ({ ...state, reload: load }), [state, load]);
  return <SiteDataContext.Provider value={value}>{children}</SiteDataContext.Provider>;
}

export function useSiteData() {
  const ctx = useContext(SiteDataContext);
  if (!ctx) throw new Error('useSiteData must be used inside SiteDataProvider');
  return ctx;
}
