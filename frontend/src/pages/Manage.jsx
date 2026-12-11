import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import { Field, useAction, useLoad } from '../components/ui';
import EventForm from './EventForm';
import { LandingBuilder, FormBuilder } from './Builders';

export function NewEvent() {
  const navigate = useNavigate();
  const [run, toast] = useAction();
  return <><h1 className="mb-4 text-2xl font-bold">Create event</h1><EventForm run={run} onSave={async (data) => navigate(`/events/${(await api.post('/events', data))._id}`)} />{toast}</>;
}
function Participants({ id, tickets, run }) {
  const [filter, setFilter] = useState({ search: '', ticket: '', from: '', to: '' });
  const [rows, setRows] = useState();
  const [open, setOpen] = useState();
  useEffect(() => {
    let stale = false;
    run(async () => { const data = await api.get(`/events/${id}/participants`, { params: filter }); if (!stale) setRows(data); });
    return () => { stale = true; };
  }, [id, filter]);
  const bind = (key) => ({ value: filter[key], onChange: (e) => setFilter({ ...filter, [key]: e.target.value }) });
  const download = () => run(async () => {
    const blob = await api.get(`/events/${id}/export`, { params: filter, responseType: 'blob' });
    const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'participants.csv' });
    link.click(); URL.revokeObjectURL(link.href);
  });
  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-4">
        <Field label="Search name, email, phone" {...bind('search')} />
        <Field label="Ticket" as="select" {...bind('ticket')}><option value="">All</option>{tickets.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}</Field>
        <Field label="From" type="date" {...bind('from')} /><Field label="To" type="date" {...bind('to')} />
      </div>
      <button className="btn-alt" onClick={download}>Export CSV</button>
      <div className="card overflow-x-auto"><table className="w-full text-left text-sm">
        <thead><tr><th className="py-2">Name</th><th>Email</th><th>Phone</th><th>Ticket</th><th /></tr></thead>
        <tbody>{rows?.map((r) => <tr key={r._id} className="border-t"><td className="py-2">{r.name}</td><td>{r.email}</td><td>{r.phone}</td><td>{r.ticket?.name}</td><td><button className="text-teal-700" onClick={() => setOpen(r)}>Details</button></td></tr>)}</tbody>
      </table>{!rows ? <p>Loading…</p> : !rows.length && <p className="text-slate-500">No participants match.</p>}</div>
      {open && <div className="card text-sm"><b>{open.regId}</b>{open.answers.map((a) => <p key={a.label}>{a.label}: {a.value || 'Not provided'}</p>)}<button className="btn-alt mt-2" onClick={() => setOpen()}>Close details</button></div>}
    </div>
  );
}
function Tickets({ url, tickets, run, reload }) {
  const submit = (id) => (e) => {
    e.preventDefault();
    const form = e.target;
    run(async () => { await api[id ? 'put' : 'post'](`${url}/tickets${id ? `/${id}` : ''}`, Object.fromEntries(new FormData(form))); if (!id) form.reset(); await reload(); }, 'Ticket saved');
  };
  return [...tickets, {}].map((t) => (
    <form key={t._id || `new-${tickets.length}`} onSubmit={submit(t._id)} className="card mb-3 grid gap-2 sm:grid-cols-4">
      <Field label="Category name" name="name" defaultValue={t.name} required />
      <Field label="Description" name="description" defaultValue={t.description} />
      <Field label="Total quantity" name="quantity" type="number" min="1" defaultValue={t.quantity} required />
      <div className="flex items-end gap-2"><button className="btn">{t._id ? 'Save' : 'Add ticket'}</button>
        {t._id && <button type="button" className="btn-alt text-red-700" onClick={() => confirm('Delete this ticket?') && run(async () => { await api.delete(`${url}/tickets/${t._id}`); await reload(); }, 'Ticket deleted')}>Delete</button>}</div>
    </form>
  ));
}
export default function Manage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const url = `/events/${id}`;
  const { data, error, reload } = useLoad(url);
  const [tab, setTab] = useState('Participants');
  const [run, toast] = useAction();
  // Reload when changing tabs so editors always start from saved data.
  const openTab = async (name) => { await reload(); setTab(name); };
  if (error) return <p className="text-red-700">{error}</p>;
  if (!data) return <p>Loading event…</p>;
  const { event, tickets } = data;
  const action = (name) => confirm(`Do you want to ${name} this event?`) && run(async () => { await api.patch(`${url}/actions/${name}`); await reload(); }, 'Event updated');
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{event.name}</h1>
      <p className="text-sm">{event.status}{event.closed && ', registrations closed'}. {event.registeredCount} registered, {event.capacity - event.registeredCount} seats left. {tickets.map((t) => `${t.name}: ${t.sold}/${t.quantity}`).join(', ')}</p>
      <div className="flex flex-wrap gap-2">
        <button className="btn" onClick={() => action(event.status === 'published' ? 'unpublish' : 'publish')}>{event.status === 'published' ? 'Unpublish' : 'Publish'}</button>
        <button className="btn-alt" onClick={() => action(event.closed ? 'reopen' : 'close')}>{event.closed ? 'Reopen' : 'Close'} registrations</button>
        <button className="btn-alt" onClick={() => action('cancel')}>Cancel event</button>
        <button className="btn-alt text-red-700" onClick={() => confirm('Delete this event and all its registrations?') && run(async () => { await api.delete(url); navigate('/dashboard'); })}>Delete event</button>
        {event.status === 'published' && <a className="btn-alt" href={`/event/${event.slug}`} target="_blank" rel="noreferrer">View public page</a>}
      </div>
      <nav className="flex flex-wrap gap-4 border-b">{['Participants', 'Details', 'Landing page', 'Form', 'Tickets'].map((t) => <button key={t} onClick={() => openTab(t)} className={`pb-2 text-sm ${tab === t ? 'border-b-2 border-teal-700 font-semibold' : ''}`}>{t}</button>)}</nav>
      {tab === 'Participants' && <Participants id={id} tickets={tickets} run={run} />}
      {tab === 'Details' && <EventForm event={event} run={run} onSave={async (body) => { await api.put(url, body); await reload(); }} />}
      {tab === 'Landing page' && <LandingBuilder event={event} landing={data.landing} run={run} />}
      {tab === 'Form' && <FormBuilder event={event} form={data.form} run={run} />}
      {tab === 'Tickets' && <Tickets url={url} tickets={tickets} run={run} reload={reload} />}
      {toast}
    </div>
  );
}
