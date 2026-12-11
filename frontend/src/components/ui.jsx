import { useEffect, useState, useCallback } from 'react';
import api from '../services/api';

export function useLoad(url) {
  const [state, setState] = useState({});
  const reload = useCallback(() => api.get(url).then((data) => setState({ data }), (e) => setState({ error: e.message })), [url]);
  useEffect(() => { setState({}); reload(); }, [reload]);
  return { ...state, reload };
}
// Runs an action and shows its success or error message.
export function useAction() {
  const [note, setNote] = useState(null);
  const run = async (action, success) => {
    setNote(null);
    try { await action(); if (success) setNote({ text: success }); }
    catch (e) { setNote({ text: e.message, bad: true }); }
  };
  const toast = note && <p role="status" onClick={() => setNote(null)} className={`fixed bottom-4 right-4 z-10 rounded-md px-4 py-3 text-sm text-white ${note.bad ? 'bg-red-700' : 'bg-slate-900'}`}>{note.text}</p>;
  return [run, toast];
}
export const Field = ({ label, as: Tag = 'input', ...props }) => (
  <label className="block text-sm font-medium">{label}<Tag className="input mt-1 font-normal" {...props} /></label>
);
export const ImageInput = ({ label, value, onChange, run }) => (
  <div className="text-sm font-medium">{label}
    <input type="file" accept="image/png,image/jpeg,image/webp" className="input mt-1" onChange={(e) => {
      const body = new FormData(); body.append('image', e.target.files[0]);
      run(async () => onChange(await api.post('/upload', body)), 'Image uploaded');
    }} />
    {value && <img src={value} alt="" className="mt-2 h-20 rounded" />}
  </div>
);
export function Landing({ event, page }) {
  return (
    <div style={{ fontFamily: page.font }} className="overflow-hidden rounded-lg border bg-white">
      <header style={{ background: page.color }} className="p-8 text-white">
        {event.logo && <img src={event.logo} alt="" className="mb-4 h-16 rounded" />}
        <h1 className="text-4xl font-bold">{page.heading}</h1>
        <p className="mt-3 max-w-2xl">{page.description}</p>
        <p className="mt-4 text-sm">{new Date(event.date).toLocaleDateString()}, {event.startTime} to {event.endTime}, {event.venue} ({event.type})</p>
      </header>
      {(page.banner || event.banner) && <img src={page.banner || event.banner} alt="" className="max-h-96 w-full object-cover" />}
      {page.sections.map((s, i) => (
        <section key={i} className="px-8 py-6">
          <h2 style={{ color: page.color }} className="text-2xl font-semibold">{s.title}</h2>
          <p className="mt-2 whitespace-pre-line">{s.content}</p>
          {s.image && <img src={s.image} alt={s.title} className="mt-3 max-h-64 rounded" />}
        </section>
      ))}
    </div>
  );
}
