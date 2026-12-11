import { useState } from 'react';
import { Field, ImageInput } from '../components/ui';
const local = (v) => v ? new Date(new Date(v) - new Date(v).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '';
export default function EventForm({ event = {}, onSave, run }) {
  const [images, setImages] = useState({ banner: event.banner || '', logo: event.logo || '' });
  const submit = (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    ['regStart', 'regEnd'].forEach((k) => { data[k] = new Date(data[k]).toISOString(); });
    run(() => onSave({ ...data, ...images }), 'Event saved');
  };
  const input = (name, label, type = 'text', value = event[name]) => <Field name={name} label={label} type={type} defaultValue={value} required min={type === 'number' ? 1 : undefined} />;
  return (
    <form onSubmit={submit} className="card grid gap-3 sm:grid-cols-2">
      {input('name', 'Event name')}{input('category', 'Category')}
      <div className="sm:col-span-2"><Field as="textarea" name="description" label="Description" defaultValue={event.description} required /></div>
      {input('date', 'Event date', 'date', event.date?.slice(0, 10))}
      <Field as="select" name="type" label="Event type" defaultValue={event.type}><option>Offline</option><option>Online</option></Field>
      {input('startTime', 'Start time', 'time')}{input('endTime', 'End time', 'time')}
      {input('venue', 'Venue or location')}{input('organizer', 'Organizer details')}
      {input('contact', 'Contact information')}{input('capacity', 'Maximum registrations', 'number')}
      {input('regStart', 'Registration opens', 'datetime-local', local(event.regStart))}{input('regEnd', 'Registration closes', 'datetime-local', local(event.regEnd))}
      {['banner', 'logo'].map((k) => <ImageInput key={k} label={`Event ${k}`} value={images[k]} run={run} onChange={(url) => setImages((old) => ({ ...old, [k]: url }))} />)}
      <button className="btn sm:col-span-2">Save event</button>
    </form>
  );
}
