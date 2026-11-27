// Pure scheduling logic — no UI code here.
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const today = () => iso(new Date());
export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const toMin = (h) => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
export const fmtTime = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

const DIFF = { easy: 1, medium: 1.35, hard: 1.7 };
const PREP = { weak: 1.5, average: 1.15, good: 0.8 };

export const defaultPrefs = { hours: 4, start: '16:00', days: [0, 1, 2, 3, 4, 6], session: 50, brk: 10 };

/** Minutes of study an exam needs: chapters x 60 x difficulty x (weak prep = more). */
export const examNeed = (e) => Math.round(e.chapters * 60 * DIFF[e.difficulty] * PREP[e.prep]);

export function generatePlan(exams, prefs, existing = []) {
  const t0 = today();
  const S = prefs.session, B = prefs.brk;
  const slotsPerDay = Math.max(0, Math.floor((prefs.hours * 60 + B) / (S + B)));
  // Keep finished work and history; only the rest is rebuilt.
  const kept = existing.filter((x) => x.done || x.date < t0);
  const upcoming = exams.filter((e) => daysBetween(t0, e.date) > 0).sort((a, b) => a.date.localeCompare(b.date));
  const lastDay = upcoming.length ? upcoming[upcoming.length - 1].date : t0;
  const days = [];
  for (let d = t0; d < lastDay; d = addDays(d, 1)) if (prefs.days.includes(parse(d).getDay())) days.push(d);
  const used = {};
  kept.forEach((k) => { used[k.date] = (used[k.date] || 0) + 1; });

  const st = {};
  upcoming.forEach((e) => {
    const total = Math.max(2, Math.ceil(examNeed(e) / S));
    const rev = Math.max(1, Math.round(total * 0.2));
    const study = total - rev;
    const mine = kept.filter((k) => k.examId === e.id);
    const kStudy = mine.filter((k) => k.type === 'study').length;
    const kRev = mine.filter((k) => k.type === 'revision').length;
    const elig = days.filter((d) => d < e.date);
    st[e.id] = { e, total: study, n: kStudy, studyLeft: Math.max(0, study - kStudy), revLeft: Math.max(0, rev - kRev), revDays: elig.slice(-2) };
  });

  const tasks = [];
  days.forEach((d) => {
    let free = slotsPerDay - (used[d] || 0);
    const picks = [];
    Object.values(st).forEach((s) => {
      if (d >= s.e.date || !s.revDays.includes(d)) return;
      const remainingDays = s.revDays.filter((x) => x >= d).length;
      let quota = Math.ceil(s.revLeft / remainingDays);
      while (free > 0 && quota > 0 && s.revLeft > 0) { picks.push({ s, type: 'revision' }); s.revLeft--; quota--; free--; }
    });
    const countToday = {};
    while (free > 0) {
      let best = null, bestScore = 0;
      Object.values(st).forEach((s) => {
        if (s.studyLeft <= 0 || d >= s.e.date) return;
        const left = days.filter((x) => x >= d && x < s.e.date).length || 1;
        const score = (s.studyLeft / left) / (1 + 0.5 * (countToday[s.e.id] || 0));
        if (score > bestScore || (score === bestScore && best && s.e.date < best.e.date)) { best = s; bestScore = score; }
      });
      if (!best) break;
      picks.push({ s: best, type: 'study' });
      best.studyLeft--; countToday[best.e.id] = (countToday[best.e.id] || 0) + 1; free--;
    }
    // Place the day's sessions after any kept ones, separated by breaks.
    let cursor = toMin(prefs.start) + (used[d] || 0) * (S + B);
    picks.sort((a, b) => a.s.e.date.localeCompare(b.s.e.date)).forEach((p) => {
      const chapter = p.type === 'study' ? Math.min(p.s.e.chapters, Math.ceil((++p.s.n / p.s.total) * p.s.e.chapters)) : null;
      tasks.push({ id: uid(), examId: p.s.e.id, date: d, start: fmtTime(cursor), duration: S, type: p.type, chapter, done: false });
      cursor += S + B;
    });
  });

  const warnings = Object.values(st)
    .filter((s) => s.studyLeft + s.revLeft > 0)
    .map((s) => ({ examId: s.e.id, minutes: (s.studyLeft + s.revLeft) * S }));
  const all = [...kept, ...tasks].sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  return { tasks: all, warnings };
}
