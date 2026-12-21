// localStorage/sessionStorage can throw (private mode, blocked storage). Never let that break the site.
const wrap = (getStore) => ({
  get(key) {
    try {
      return getStore()?.getItem(key) ?? null;
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      getStore()?.setItem(key, value);
    } catch {
      /* ignore */
    }
  },
  remove(key) {
    try {
      getStore()?.removeItem(key);
    } catch {
      /* ignore */
    }
  },
  getJSON(key) {
    try {
      return JSON.parse(this.get(key) || 'null');
    } catch {
      return null;
    }
  },
  setJSON(key, value) {
    this.set(key, JSON.stringify(value));
  },
});

export const storage = wrap(() => (typeof window !== 'undefined' ? window.localStorage : null));
export const session = wrap(() => (typeof window !== 'undefined' ? window.sessionStorage : null));
