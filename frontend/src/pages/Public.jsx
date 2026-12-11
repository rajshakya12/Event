import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../services/api';
import { Field, Landing, useAction, useLoad } from '../components/ui';

function Input({ f }) {
  const label = f.label + (f.required ? ' *' : '');
  if (['radio', 'checkbox'].includes(f.type)) return <fieldset className="text-sm"><legend className="font-medium">{label}</legend>{f.options.map((o) => <label key={o} className="mr-4"><input type={f.type} name={f.key} value={o} required={f.required && f.type === 'radio'} /> {o}</label>)}</fieldset>;
  if (f.type === 'select') return <Field as="select" label={label} name={f.key} required={f.required}><option value="">Select…</option>{f.options.map((o) => <option key={o}>{o}</option>)}</Field>;
  return <Field label={label} name={f.key} required={f.required} {...(f.type === 'textarea' ? { as: 'textarea' } : { type: f.type })} />;
}
export default function Public() {
  const { slug } = useParams();
  const { data, error, reload } = useLoad(`/public/${slug}`);
  const [done, setDone] = useState();
  const [busy, setBusy] = useState(false);
  const [run, toast] = useAction();
  if (done) return <div className="card mx-auto max-w-md text-center"><h1 className="text-2xl font-bold">You’re registered</h1><p className="mt-3">{done.name}, your {done.ticket} is confirmed.</p><p className="mt-2 font-semibold">{done.regId}</p><p className="text-sm text-slate-500">Keep this registration ID.</p><Link className="btn mt-4" to={`/event/${slug}`} onClick={() => { setDone(); reload(); }}>Back to event</Link></div>;
  if (error) return <p className="card">{error}</p>;
  if (!data) return <p>Loading event…</p>;
  const submit = async (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    const values = Object.fromEntries(data.form.fields.map((f) => [f.key, f.type === 'checkbox' ? form.getAll(f.key) : form.get(f.key)]));
    setBusy(true);
    await run(async () => setDone(await api.post(`/public/${slug}/register`, { ticketId: form.get('ticketId'), values })));
    setBusy(false);
  };
  return (
    <div className="space-y-6">
      <Landing event={data.event} page={data.landing} />
      <p className="text-sm">Organized by {data.event.organizer}. Contact: {data.event.contact}</p>
      {!data.open ? <p className="card">Registration is currently closed.</p> : (
        <form onSubmit={submit} className="card space-y-3">
          <h2 className="text-xl font-semibold">Register ({data.remaining} seats left)</h2>
          <Field as="select" label="Ticket category *" name="ticketId" required><option value="">Select…</option>{data.tickets.map((t) => <option key={t._id} value={t._id} disabled={t.sold >= t.quantity}>{t.name} ({t.quantity - t.sold} left) {t.description}</option>)}</Field>
          {data.form.fields.map((f) => <Input key={f.key} f={f} />)}
          <button className="btn" disabled={busy}>{busy ? 'Registering…' : 'Register'}</button>
        </form>
      )}
      {toast}
    </div>
  );
}
