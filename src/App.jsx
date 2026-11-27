import { useEffect, useState } from 'react';
import { LayoutDashboard, CalendarDays, CalendarCheck, BarChart3, Settings as SettingsIcon, CheckCircle2, XCircle, Languages } from 'lucide-react';
import { Ctx, Logo, Modal } from './components.jsx';
import { Landing, Dashboard, Exams, Plan, Progress, Settings, ExamForm, TaskForm } from './pages.jsx';
import { dict } from './lib/i18n.js';
import { load, save, wipe, emptyState, validImport } from './lib/storage.js';
import { generatePlan, uid, today } from './lib/scheduler.js';

const NAV = [['dashboard', LayoutDashboard], ['exams', CalendarDays], ['plan', CalendarCheck], ['progress', BarChart3], ['settings', SettingsIcon]];
const VIEWS = { dashboard: Dashboard, exams: Exams, plan: Plan, progress: Progress, settings: Settings };

export default function App() {
  const [state, setState] = useState(load);
  const [view, setView] = useState(() => (load().started ? 'dashboard' : 'landing'));
  const [modal, setModal] = useState(null);
  const [ask, setAsk] = useState(null);
  const [toast, setToast] = useState(null);
  const lang = state.lang;
  const t = (k) => dict[lang][k] ?? dict.ar[k] ?? k;

  useEffect(() => { save(state); }, [state]);
  useEffect(() => { document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'; document.title = lang === 'ar' ? 'خُطوة | KHUTWA' : 'KHUTWA | خُطوة'; }, [lang]);
  useEffect(() => { if (toast) { const id = setTimeout(() => setToast(null), 3200); return () => clearTimeout(id); } }, [toast]);
  useEffect(() => { window.scrollTo(0, 0); }, [view]);

  const set = (patch) => setState((s) => ({ ...s, ...patch }));
  const go = setView;
  const ok = (m) => setToast({ m, ok: true });
  const bad = (m) => setToast({ m, ok: false });
  const confirm = (msg, onOk) => setAsk({ msg, onOk });

  const act = {
    openExam: (exam) => setModal({ type: 'exam', item: exam }),
    openTask: (task) => {
      if (!task && !state.exams.some((e) => e.date >= today())) return bad(t('needExams'));
      setModal({ type: 'task', item: task });
    },
    saveExam: (data) => {
      setState((s) => ({ ...s, stale: s.tasks.length > 0 || s.stale, exams: data.id ? s.exams.map((e) => (e.id === data.id ? data : e)) : [...s.exams, { ...data, id: uid() }] }));
      setModal(null); ok(t('okSaved'));
    },
    delExam: (id) => confirm(`${t('confirmDel')} ${t('delExamNote')}`, () => {
      setState((s) => ({ ...s, exams: s.exams.filter((e) => e.id !== id), tasks: s.tasks.filter((k) => k.examId !== id), warnings: s.warnings.filter((w) => w.examId !== id) }));
      ok(t('okDeleted'));
    }),
    saveTask: (data) => {
      setState((s) => ({ ...s, tasks: (data.id ? s.tasks.map((k) => (k.id === data.id ? data : k)) : [...s.tasks, { ...data, id: uid() }]).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)) }));
      setModal(null); ok(t('okSaved'));
    },
    delTask: (id) => confirm(t('confirmDel'), () => { setState((s) => ({ ...s, tasks: s.tasks.filter((k) => k.id !== id) })); ok(t('okDeleted')); }),
    toggle: (id) => setState((s) => ({ ...s, tasks: s.tasks.map((k) => (k.id === id ? { ...k, done: !k.done } : k)) })),
    savePrefs: (prefs) => { setState((s) => ({ ...s, prefs, prefsSet: true, stale: s.tasks.length > 0 || s.stale })); ok(t('okSaved')); },
    generate: () => {
      if (!state.exams.some((e) => e.date > today())) return bad(t('needExams'));
      const run = () => {
        setState((s) => { const r = generatePlan(s.exams, s.prefs, s.tasks); return { ...s, tasks: r.tasks, warnings: r.warnings, stale: false }; });
        ok(t('okPlan')); setView('plan');
      };
      state.tasks.length ? confirm(t('confirmRegen'), run) : run();
    },
    exportData: () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `khutwa-backup-${today()}.json`; a.click(); URL.revokeObjectURL(a.href); ok(t('okExport'));
    },
    importData: (e) => {
      const file = e.target.files?.[0]; e.target.value = '';
      if (!file) return;
      const r = new FileReader();
      r.onload = () => {
        try { const o = JSON.parse(r.result); if (!validImport(o)) throw new Error('bad'); setState({ ...emptyState, ...o, lang: o.lang || lang, started: true }); ok(t('okImport')); } catch { bad(t('badImport')); }
      };
      r.readAsText(file);
    },
    clearAll: () => confirm(t('confirmClear'), () => { wipe(); setState({ ...emptyState, lang }); setView('landing'); ok(t('okCleared')); }),
  };

  const ctx = { state, set, t, lang, go, act };
  const Page = VIEWS[view];

  return (
    <Ctx.Provider value={ctx}>
      {view === 'landing' || !Page ? <Landing /> : (
        <div className="min-h-screen pb-24 md:pb-0">
          <header className="sticky top-0 z-30 bg-ivory/90 backdrop-blur border-b border-olive/10">
            <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
              <button onClick={() => go('landing')} aria-label={t('back')}><Logo size={32} /></button>
              <nav className="hidden md:flex gap-1">{NAV.map(([k, I]) => (
                <button key={k} onClick={() => go(k)} className={`btn !py-2 ${view === k ? 'bg-olive text-ivory' : 'hover:bg-olive/5'}`}><I size={16} />{t('nav_' + k)}</button>))}</nav>
              <button className="btn-ghost !py-2" onClick={() => set({ lang: lang === 'ar' ? 'en' : 'ar' })} title={t('language')}><Languages size={16} />{lang === 'ar' ? 'EN' : 'ع'}</button>
            </div>
          </header>
          <main className="max-w-6xl mx-auto px-4 py-6"><Page /></main>
          <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-olive/10 grid grid-cols-5 pb-[env(safe-area-inset-bottom)]">
            {NAV.map(([k, I]) => (
              <button key={k} onClick={() => go(k)} className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${view === k ? 'text-olive' : 'text-olive/50'}`}>
                <I size={20} className={view === k ? 'text-gold' : ''} />{t('nav_' + k)}</button>))}
          </nav>
        </div>
      )}
      {modal?.type === 'exam' && <ExamForm exam={modal.item} onSave={act.saveExam} onClose={() => setModal(null)} />}
      {modal?.type === 'task' && <TaskForm task={modal.item} onSave={act.saveTask} onClose={() => setModal(null)} />}
      {ask && (
        <Modal title={t('confirm')} onClose={() => setAsk(null)}>
          <p className="text-sm">{ask.msg}</p>
          <div className="flex gap-2 justify-end mt-5"><button className="btn-ghost" onClick={() => setAsk(null)}>{t('cancel')}</button><button className="btn-primary" onClick={() => { const f = ask.onOk; setAsk(null); f(); }}>{t('confirm')}</button></div>
        </Modal>
      )}
      {toast && (
        <div role="status" className={`fixed z-[60] top-4 inset-x-4 mx-auto max-w-sm rounded-xl px-4 py-3 text-sm font-medium shadow-soft flex items-center gap-2 ${toast.ok ? 'bg-olive text-ivory' : 'bg-clay text-white'}`}>
          {toast.ok ? <CheckCircle2 size={18} className="text-gold" /> : <XCircle size={18} />}{toast.m}
        </div>
      )}
    </Ctx.Provider>
  );
}
