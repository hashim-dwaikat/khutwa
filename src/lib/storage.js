import { defaultPrefs } from './scheduler.js';
const KEY = 'khutwa:v1';
export const emptyState = { lang: 'ar', started: false, prefsSet: false, exams: [], prefs: defaultPrefs, tasks: [], warnings: [], stale: false };
export function load() {
  try { const raw = localStorage.getItem(KEY); return raw ? { ...emptyState, ...JSON.parse(raw) } : emptyState; } catch { return emptyState; }
}
export function save(state) { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or blocked */ } }
export function wipe() { try { localStorage.removeItem(KEY); } catch { /* ignore */ } }
export function validImport(o) {
  return o && Array.isArray(o.exams) && Array.isArray(o.tasks) && o.prefs && typeof o.prefs.hours === 'number' && Array.isArray(o.prefs.days);
}
