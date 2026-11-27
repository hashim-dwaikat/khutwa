import { useState } from 'react';
import { CalendarPlus, Sparkles, Check, Undo2, Pencil, Trash2, Clock, ListChecks, CalendarDays, Download, Upload, AlertTriangle, ArrowLeft, ArrowRight, Timer, BarChart3, ShieldCheck, Settings as Cog } from 'lucide-react';
import { useApp, Logo, Field, Empty, Ring, Bar, Modal } from './components.jsx';
import { today, daysBetween, parse, examNeed } from './lib/scheduler.js';
import { validImport } from './lib/storage.js';

export const useFmt = () => {
  const { lang } = useApp();
  return (s, o = { weekday: 'long', day: 'numeric', month: 'long' }) => parse(s).toLocaleDateString(lang === 'ar' ? 'ar-PS' : 'en-GB', o);
};
const urgency = (n) => (n <= 3 ? 'bg-clay/10 text-clay' : n <= 7 ? 'bg-gold-100 text-[#8a6a25]' : 'bg-olive-100 text-olive');
export const taskTitle = (k, t) => k.title || (k.type === 'revision' ? t('revision') : `${t('chapter')} ${k.chapter}`);

/* ---------- Forms ---------- */
export function ExamForm({ exam, onSave, onClose }) {
  const { t } = useApp();
  const [f, setF] = useState(exam || { name: '', date: '', difficulty: 'medium', prep: 'average', chapters: 5, notes: '' });
  const [err, setErr] = useState({});
  const up = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = (e) => {
    e.preventDefault();
    const er = {};
    if (!f.name.trim()) er.name = t('eName');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date) || isNaN(parse(f.date))) er.date = t('eDate');
    else if (!exam && f.date < today()) er.date = t('ePast');
    const ch = Number(f.chapters);
    if (!Number.isInteger(ch) || ch < 1 || ch > 50) er.chapters = t('eCh');
    setErr(er);
    if (Object.keys(er).length) return;
    onSave({ ...f, name: f.name.trim(), chapters: ch });
  };
  const Sel = ({ k, opts }) => (<select className="input" value={f[k]} onChange={up(k)}>{opts.map((o) => <option key={o} value={o}>{t(o)}</option>)}</select>);
  return (
    <Modal title={exam ? t('editExam') : t('addExam')} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3" noValidate>
        <Field label={t('subject')} error={err.name}><input className="input" value={f.name} onChange={up('name')} autoFocus /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('date')} error={err.date}><input type="date" className="input" value={f.date} onChange={up('date')} /></Field>
          <Field label={t('chapters')} error={err.chapters}><input type="number" min="1" max="50" className="input" value={f.chapters} onChange={up('chapters')} /></Field>
          <Field label={t('difficulty')}><Sel k="difficulty" opts={['easy', 'medium', 'hard']} /></Field>
          <Field label={t('prep')}><Sel k="prep" opts={['weak', 'average', 'good']} /></Field>
        </div>
        <Field label={t('notes')}><textarea className="input" rows="2" value={f.notes} onChange={up('notes')} /></Field>
        <div className="flex gap-2 justify-end pt-2"><button type="button" className="btn-ghost" onClick={onClose}>{t('cancel')}</button><button className="btn-primary">{t('save')}</button></div>
      </form>
    </Modal>
  );
}

export function TaskForm({ task, onSave, onClose }) {
  const { t, state } = useApp();
  const live = state.exams.filter((e) => e.date >= today());
  const [f, setF] = useState(task || { examId: live[0]?.id || '', date: today(), start: state.prefs.start, duration: state.prefs.session, type: 'study', chapter: 1, title: '', done: false });
  const [err, setErr] = useState({});
  const up = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = (e) => {
    e.preventDefault();
    const er = {};
    if (!f.examId) er.examId = t('needExams');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date)) er.date = t('eDate');
    const ex = state.exams.find((x) => x.id === f.examId);
    if (ex && f.date >= ex.date) er.date = t('eDate');
    if (!/^\d{2}:\d{2}$/.test(f.start)) er.start = t('eTime');
    const d = Number(f.duration);
    if (!(d >= 10 && d <= 240)) er.duration = t('eDur');
    setErr(er);
    if (Object.keys(er).length) return;
    onSave({ ...f, duration: d, chapter: Number(f.chapter) || 1 });
  };
  return (
    <Modal title={task ? t('editTask') : t('addTask')} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3" noValidate>
        <Field label={t('subject')} error={err.examId}>
          <select className="input" value={f.examId} onChange={up('examId')}>{state.exams.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('date')} error={err.date}><input type="date" className="input" value={f.date} onChange={up('date')} /></Field>
          <Field label={t('startTime')} error={err.start}><input type="time" className="input" value={f.start} onChange={up('start')} /></Field>
          <Field label={t('session')} error={err.duration}><input type="number" className="input" value={f.duration} onChange={up('duration')} /></Field>
          <Field label="—"><select className="input" value={f.type} onChange={up('type')}><option value="study">{t('study')}</option><option value="revision">{t('revision')}</option></select></Field>
        </div>
        <Field label={t('custom')}><input className="input" value={f.title || ''} onChange={up('title')} /></Field>
        <div className="flex gap-2 justify-end pt-2"><button type="button" className="btn-ghost" onClick={onClose}>{t('cancel')}</button><button className="btn-primary">{t('save')}</button></div>
      </form>
    </Modal>
  );
}

/* ---------- Shared bits ---------- */
export function TaskRow({ k }) {
  const { t, state, act } = useApp();
  const ex = state.exams.find((e) => e.id === k.examId);
  return (
    <div className={`flex items-center gap-3 p-3 rounded-xl border border-olive/10 ${k.done ? 'bg-olive-100/60' : 'bg-white'}`}>
      <button onClick={() => act.toggle(k.id)} title={k.done ? t('undo') : t('markDone')} aria-label={k.done ? t('undo') : t('markDone')}
        className={`w-9 h-9 shrink-0 rounded-full grid place-items-center border-2 transition-colors ${k.done ? 'bg-olive border-olive text-ivory' : 'border-gold text-transparent hover:text-gold'}`}>
        {k.done ? <Check size={18} /> : <Check size={18} />}
      </button>
      <div className="min-w-0 flex-1">
        <p className={`font-semibold truncate ${k.done ? 'line-through opacity-50' : ''}`}>{ex?.name || '—'}</p>
        <p className="text-xs opacity-60 flex items-center gap-1.5 flex-wrap"><span>{taskTitle(k, t)}</span><span className="inline-flex items-center gap-1"><Clock size={12} />{k.start} · {k.duration} {t('min')}</span></p>
      </div>
      <button className="p-2 rounded-lg hover:bg-olive/5" title={t('edit')} aria-label={t('edit')} onClick={() => act.openTask(k)}><Pencil size={16} /></button>
      <button className="p-2 rounded-lg hover:bg-clay/10 text-clay" title={t('delete')} aria-label={t('delete')} onClick={() => act.delTask(k.id)}><Trash2 size={16} /></button>
    </div>
  );
}

export function ExamCard({ e, compact }) {
  const { t, act } = useApp();
  const fmt = useFmt();
  const n = daysBetween(today(), e.date);
  const past = n < 0;
  return (
    <div className={`card p-4 ${past ? 'opacity-60' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0"><h3 className="font-bold text-lg truncate">{e.name}</h3><p className="text-sm opacity-60">{fmt(e.date)}</p></div>
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full whitespace-nowrap ${past ? 'bg-olive/10' : urgency(n)}`}>{past ? t('passed') : t('days_left')(n)}</span>
      </div>
      <div className="flex gap-2 mt-3 text-xs flex-wrap">
        <span className="px-2 py-1 rounded-lg bg-olive/5">{t(e.difficulty)}</span><span className="px-2 py-1 rounded-lg bg-olive/5">{t('prep')}: {t(e.prep)}</span><span className="px-2 py-1 rounded-lg bg-olive/5">{e.chapters} {t('chapters').split(' ')[0]}</span>
      </div>
      {e.notes && !compact && <p className="text-sm opacity-70 mt-3">{e.notes}</p>}
      {!compact && (
        <div className="flex gap-2 mt-4">
          <button className="btn-ghost !py-1.5" onClick={() => act.openExam(e)}><Pencil size={14} />{t('edit')}</button>
          <button className="btn-ghost !py-1.5 text-clay" onClick={() => act.delExam(e.id)}><Trash2 size={14} />{t('delete')}</button>
        </div>
      )}
    </div>
  );
}

/* ---------- Landing ---------- */
export function Landing() {
  const { t, lang, set, go } = useApp();
  const Arrow = lang === 'ar' ? ArrowLeft : ArrowRight;
  const begin = () => { set({ started: true }); go('dashboard'); };
  const steps = [[CalendarPlus, 'h1'], [Clock, 'h2'], [Sparkles, 'h3']];
  const feats = [[Sparkles, 'f1'], [Timer, 'f2'], [BarChart3, 'f3'], [ShieldCheck, 'f4']];
  return (
    <div>
      <header className="max-w-6xl mx-auto px-4 py-5 flex items-center justify-between">
        <Logo />
        <button className="btn-ghost" onClick={() => set({ lang: lang === 'ar' ? 'en' : 'ar' })}>{lang === 'ar' ? 'English' : 'العربية'}</button>
      </header>
      <section className="max-w-6xl mx-auto px-4 pt-10 pb-16 grid lg:grid-cols-2 gap-10 items-center">
        <div>
          <h1 className="text-4xl sm:text-5xl font-bold leading-tight">{t('slogan')}</h1>
          <p className="mt-5 text-lg opacity-75 max-w-xl leading-relaxed">{t('heroText')}</p>
          <button className="btn-gold mt-8 !px-7 !py-3.5 text-base" onClick={begin}>{t('start')}<Arrow size={18} /></button>
          <p className="mt-5 text-sm opacity-60">{t('forAll')}</p>
        </div>
        <div className="card p-5 bg-olive text-ivory border-0" aria-hidden="true">
          <div className="flex justify-between items-center mb-4"><span className="font-bold">{t('today')}</span><span className="text-xs bg-gold text-olive rounded-full px-2.5 py-1 font-semibold">{t('days_left')(4)}</span></div>
          {[['٣٠٪', 0], ['٦٠٪', 1], ['٩٠٪', 2]].map(([p, i]) => (
            <div key={i} className="flex items-center gap-3 bg-ivory/10 rounded-xl p-3 mb-2">
              <span className={`w-7 h-7 rounded-full grid place-items-center ${i === 0 ? 'bg-gold text-olive' : 'border-2 border-gold'}`}>{i === 0 && <Check size={15} />}</span>
              <div className="flex-1"><div className="h-2 rounded bg-ivory/30 w-2/3 mb-1.5" /><div className="h-2 rounded bg-ivory/15 w-1/3" /></div>
              <span className="text-xs opacity-70">{16 + i * 1}:00</span>
            </div>
          ))}
          <div className="mt-4 h-2.5 rounded-full bg-ivory/20"><div className="h-full w-2/3 bg-gold rounded-full" /></div>
        </div>
      </section>
      <section className="bg-white py-16"><div className="max-w-6xl mx-auto px-4">
        <h2 className="text-2xl font-bold mb-8">{t('how')}</h2>
        <div className="grid md:grid-cols-3 gap-5">{steps.map(([I, k], i) => (
          <div key={k} className="card p-6"><div className="flex items-center gap-3 mb-3"><span className="w-10 h-10 rounded-xl bg-olive text-gold grid place-items-center"><I size={20} /></span><span className="text-sm font-bold opacity-50">{i + 1}</span></div><h3 className="font-bold text-lg">{t(k)}</h3><p className="text-sm opacity-65 mt-1">{t(k + 'd')}</p></div>
        ))}</div>
      </div></section>
      <section className="py-16"><div className="max-w-6xl mx-auto px-4">
        <h2 className="text-2xl font-bold mb-8">{t('features')}</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">{feats.map(([I, k]) => (
          <div key={k}><I className="text-gold mb-3" size={26} /><h3 className="font-bold">{t(k)}</h3><p className="text-sm opacity-65 mt-1">{t(k + 'd')}</p></div>
        ))}</div>
        <button className="btn-primary mt-10" onClick={begin}>{t('start')}</button>
      </div></section>
      <footer className="bg-olive text-ivory py-8"><div className="max-w-6xl mx-auto px-4 flex flex-wrap gap-4 items-center justify-between"><Logo light /><p className="text-sm opacity-70">{t('footer')}</p></div></footer>
    </div>
  );
}

/* ---------- Dashboard ---------- */
export function Dashboard() {
  const { t, state, act, go } = useApp();
  const t0 = today();
  const up = state.exams.filter((e) => e.date >= t0).sort((a, b) => a.date.localeCompare(b.date));
  const todays = state.tasks.filter((k) => k.date === t0).sort((a, b) => a.start.localeCompare(b.start));
  const done = state.tasks.filter((k) => k.done).length;
  const total = state.tasks.length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const near = up[0];
  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl sm:text-3xl font-bold">{t('welcome')}</h1><p className="opacity-60 mt-1">{t('slogan')}</p></div>
      {!state.prefsSet && (
        <div className="card p-4 flex flex-wrap items-center justify-between gap-3 bg-gold-100 border-gold/30">
          <p className="text-sm font-medium">{t('setPrefs')}</p><button className="btn-primary" onClick={() => go('settings')}>{t('goPrefs')}</button>
        </div>
      )}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-4"><p className="text-sm opacity-60">{t('upcoming')}</p><p className="text-3xl font-bold mt-1">{up.length}</p></div>
        <div className="card p-4"><p className="text-sm opacity-60">{t('nearest')}</p>{near ? <><p className="text-xl font-bold mt-1">{t('days_left')(daysBetween(t0, near.date))}</p><p className="text-xs opacity-60 truncate">{near.name}</p></> : <p className="text-xl font-bold mt-1">—</p>}</div>
        <div className="card p-4"><p className="text-sm opacity-60">{t('done')} / {t('remaining')}</p><p className="text-3xl font-bold mt-1">{done}<span className="opacity-30"> / </span>{total - done}</p></div>
        <div className="card p-4 flex items-center justify-between"><p className="text-sm opacity-60">{t('overall')}</p><Ring pct={pct} size={70} /></div>
      </div>
      <div className="grid lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 space-y-3">
          <h2 className="font-bold text-lg">{t('today')}</h2>
          {todays.length ? todays.map((k) => <TaskRow key={k.id} k={k} />) : <div className="card p-6 text-sm opacity-70">{t('noToday')}</div>}
        </section>
        <section className="space-y-3">
          <h2 className="font-bold text-lg">{t('quick')}</h2>
          <button className="btn-primary w-full" onClick={() => act.openExam(null)}><CalendarPlus size={18} />{t('addExam')}</button>
          <button className="btn-gold w-full" onClick={act.generate}><Sparkles size={18} />{state.tasks.length ? t('regen') : t('genPlan')}</button>
          <button className="btn-ghost w-full" onClick={() => act.openTask(null)}><ListChecks size={18} />{t('addTask')}</button>
        </section>
      </div>
      <section className="space-y-3">
        <h2 className="font-bold text-lg">{t('upcoming')}</h2>
        {up.length ? <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{up.slice(0, 3).map((e) => <ExamCard key={e.id} e={e} compact />)}</div>
          : <Empty icon={CalendarDays} title={t('noExams')} text={t('noExamsD')} action={<button className="btn-primary" onClick={() => act.openExam(null)}>{t('addExam')}</button>} />}
      </section>
    </div>
  );
}

/* ---------- Exams ---------- */
export function Exams() {
  const { t, state, act } = useApp();
  const list = [...state.exams].sort((a, b) => a.date.localeCompare(b.date));
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-bold">{t('nav_exams')}</h1><button className="btn-primary" onClick={() => act.openExam(null)}><CalendarPlus size={18} />{t('addExam')}</button></div>
      {list.length ? <div className="grid md:grid-cols-2 gap-4">{list.map((e) => <ExamCard key={e.id} e={e} />)}</div>
        : <Empty icon={CalendarDays} title={t('noExams')} text={t('noExamsD')} action={<button className="btn-primary" onClick={() => act.openExam(null)}>{t('addExam')}</button>} />}
    </div>
  );
}

/* ---------- Plan ---------- */
export function Plan() {
  const { t, state, act } = useApp();
  const fmt = useFmt();
  const groups = {};
  state.tasks.forEach((k) => { (groups[k.date] = groups[k.date] || []).push(k); });
  const dates = Object.keys(groups).sort();
  const t0 = today();
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t('nav_plan')}</h1>
        <div className="flex gap-2"><button className="btn-ghost" onClick={() => act.openTask(null)}><ListChecks size={18} />{t('addTask')}</button><button className="btn-gold" onClick={act.generate}><Sparkles size={18} />{state.tasks.length ? t('regen') : t('genPlan')}</button></div>
      </div>
      {state.stale && state.tasks.length > 0 && <div className="card p-4 bg-gold-100 border-gold/30 text-sm font-medium">{t('stale')}</div>}
      {state.warnings.length > 0 && (
        <div className="card p-4 border-clay/30 bg-clay/5">
          <p className="font-bold text-clay flex items-center gap-2"><AlertTriangle size={18} />{t('warnTitle')}</p>
          <ul className="mt-2 text-sm space-y-1">{state.warnings.map((w) => <li key={w.examId}>{t('warnText')(state.exams.find((e) => e.id === w.examId)?.name || '—', w.minutes)}</li>)}</ul>
        </div>
      )}
      {dates.length ? dates.map((d) => (
        <section key={d} className={`space-y-2 ${d < t0 ? 'opacity-70' : ''}`}>
          <h2 className="font-bold text-sm opacity-70 pt-2">{fmt(d)}{d === t0 && ` — ${t('today')}`}</h2>
          {groups[d].map((k) => <TaskRow key={k.id} k={k} />)}
        </section>
      )) : <Empty icon={Sparkles} title={t('noPlan')} text={t('noPlanD')} action={<button className="btn-gold" onClick={act.generate}>{t('genPlan')}</button>} />}
    </div>
  );
}

/* ---------- Progress ---------- */
export function Progress() {
  const { t, state } = useApp();
  const fmt = useFmt();
  const hrs = (min) => (Math.round((min / 60) * 10) / 10);
  const sum = (arr) => arr.reduce((a, k) => a + k.duration, 0);
  const done = state.tasks.filter((k) => k.done);
  const pct = state.tasks.length ? Math.round((done.length / state.tasks.length) * 100) : 0;
  const t0 = today();
  const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 13 + i); return d.toISOString ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : ''; });
  const max = Math.max(60, ...days.map((d) => sum(state.tasks.filter((k) => k.date === d))));
  if (!state.tasks.length) return <Empty icon={BarChart3} title={t('noPlan')} text={t('noPlanD')} />;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t('nav_progress')}</h1>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-4 flex items-center justify-between"><p className="text-sm opacity-60">{t('overall')}</p><Ring pct={pct} size={80} /></div>
        <div className="card p-4"><p className="text-sm opacity-60">{t('taskDone')}</p><p className="text-3xl font-bold mt-1">{done.length}</p></div>
        <div className="card p-4"><p className="text-sm opacity-60">{t('remaining')}</p><p className="text-3xl font-bold mt-1">{state.tasks.length - done.length}</p></div>
        <div className="card p-4"><p className="text-sm opacity-60">{t('planned')} / {t('doneHours')}</p><p className="text-3xl font-bold mt-1">{hrs(sum(state.tasks))}<span className="opacity-30"> / </span>{hrs(sum(done))}</p></div>
      </div>
      <section className="card p-5 space-y-4">
        <h2 className="font-bold">{t('perSubject')}</h2>
        {state.exams.map((e) => {
          const ts = state.tasks.filter((k) => k.examId === e.id); const d = ts.filter((k) => k.done).length; const p = ts.length ? Math.round((d / ts.length) * 100) : 0;
          return <div key={e.id}><div className="flex justify-between text-sm mb-1.5"><span className="font-medium">{e.name}</span><span className="opacity-60">{d}/{ts.length} · {p}%</span></div><Bar pct={p} /></div>;
        })}
      </section>
      <section className="card p-5">
        <h2 className="font-bold mb-4">{t('last14')}</h2>
        <div className="flex items-end gap-1.5 h-40" dir="ltr">
          {days.map((d) => {
            const pl = sum(state.tasks.filter((k) => k.date === d)); const dn = sum(state.tasks.filter((k) => k.date === d && k.done));
            return (
              <div key={d} className="flex-1 h-full flex flex-col justify-end items-center gap-1" title={`${fmt(d, { day: 'numeric', month: 'short' })}: ${hrs(dn)} / ${hrs(pl)} ${t('hrs')}`}>
                <div className="w-full relative flex items-end" style={{ height: `${(pl / max) * 100}%` }}><div className="absolute inset-0 rounded-t bg-olive/15" /><div className="relative w-full rounded-t bg-gold" style={{ height: pl ? `${(dn / pl) * 100}%` : 0 }} /></div>
                <span className={`text-[10px] ${d === t0 ? 'font-bold' : 'opacity-50'}`}>{d.slice(8)}</span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

/* ---------- Settings ---------- */
export function Settings() {
  const { t, lang, state, set, act } = useApp();
  const [p, setP] = useState(state.prefs);
  const [err, setErr] = useState('');
  const num = (k) => (e) => setP({ ...p, [k]: e.target.value === '' ? '' : Number(e.target.value) });
  const toggle = (i) => setP({ ...p, days: p.days.includes(i) ? p.days.filter((x) => x !== i) : [...p.days, i] });
  const submit = (e) => {
    e.preventDefault();
    if (!(p.hours >= 1 && p.hours <= 12) || !(p.session >= 20 && p.session <= 120) || !(p.brk >= 0 && p.brk <= 60) || !p.days.length || !/^\d{2}:\d{2}$/.test(p.start)) { setErr(t('eTime')); return; }
    setErr(''); act.savePrefs(p);
  };
  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold">{t('nav_settings')}</h1>
      <form onSubmit={submit} className="card p-5 space-y-4" noValidate>
        <h2 className="font-bold">{t('prefsTitle')}</h2>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('hours')}><input type="number" min="1" max="12" step="0.5" className="input" value={p.hours} onChange={num('hours')} /></Field>
          <Field label={t('startTime')}><input type="time" className="input" value={p.start} onChange={(e) => setP({ ...p, start: e.target.value })} /></Field>
          <Field label={t('session')}><input type="number" min="20" max="120" step="5" className="input" value={p.session} onChange={num('session')} /></Field>
          <Field label={t('brk')}><input type="number" min="0" max="60" step="5" className="input" value={p.brk} onChange={num('brk')} /></Field>
        </div>
        <div><p className="label">{t('weekdays')}</p><div className="flex flex-wrap gap-2">{t('dayNames').map((n, i) => (
          <button type="button" key={i} onClick={() => toggle(i)} aria-pressed={p.days.includes(i)} className={`px-3 py-2 rounded-xl text-sm font-medium border ${p.days.includes(i) ? 'bg-olive text-ivory border-olive' : 'border-olive/15'}`}>{n}</button>))}</div></div>
        {err && <p className="text-clay text-sm">{err}</p>}
        <button className="btn-primary">{t('save')}</button>
      </form>
      <section className="card p-5 space-y-3">
        <h2 className="font-bold">{t('language')}</h2>
        <div className="flex gap-2">{[['ar', 'العربية'], ['en', 'English']].map(([c, n]) => <button key={c} className={lang === c ? 'btn-primary' : 'btn-ghost'} onClick={() => set({ lang: c })}>{n}</button>)}</div>
      </section>
      <section className="card p-5 space-y-3">
        <h2 className="font-bold">{t('data')}</h2>
        <p className="text-sm bg-gold-100 rounded-xl p-3 flex gap-2"><ShieldCheck size={18} className="shrink-0 text-gold" />{t('localNote')}</p>
        <div className="flex flex-wrap gap-2">
          <button className="btn-ghost" onClick={act.exportData}><Download size={16} />{t('export')}</button>
          <label className="btn-ghost cursor-pointer"><Upload size={16} />{t('import')}<input type="file" accept="application/json,.json" className="hidden" onChange={act.importData} /></label>
          <button className="btn-danger" onClick={act.clearAll}><Trash2 size={16} />{t('clear')}</button>
        </div>
      </section>
    </div>
  );
}
export { validImport, examNeed, Cog };
