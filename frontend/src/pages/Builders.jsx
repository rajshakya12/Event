import { useState } from 'react';
import api from '../services/api';
import { Field, ImageInput, Landing } from '../components/ui';
const SECTIONS = ['About the Event', 'Event Highlights', 'Event Schedule', 'Speakers / Guests', 'Sponsors', 'Venue Details', 'Frequently Asked Questions', 'Contact Information'];
const TYPES = ['text', 'textarea', 'email', 'tel', 'number', 'select', 'radio', 'checkbox', 'date'];

export function LandingBuilder({ event, landing, run }) {
  const [page, setPage] = useState(landing);
  const [preview, setPreview] = useState(false);
  const set = (key, value) => setPage((p) => ({ ...p, [key]: value }));
  const edit = (i, key, value) => setPage((p) => ({ ...p, sections: p.sections.map((s, n) => n === i ? { ...s, [key]: value } : s) }));
  const move = (i, step) => { const list = [...page.sections]; [list[i], list[i + step]] = [list[i + step], list[i]]; set('sections', list); };
  const bar = (
    <div className="flex gap-2">
      <button className="btn-alt" onClick={() => setPreview(!preview)}>{preview ? 'Back to editing' : 'Preview'}</button>
      <button className="btn" onClick={() => run(() => api.put(`/events/${event._id}/landing`, page), 'Page saved')}>Save page</button>
    </div>
  );
  if (preview) return <div className="space-y-3">{bar}<Landing event={event} page={page} /></div>;
  return (
    <div className="space-y-3">{bar}
      <div className="card space-y-3">
        <Field label="Heading" value={page.heading} onChange={(e) => set('heading', e.target.value)} />
        <Field label="Description" as="textarea" value={page.description} onChange={(e) => set('description', e.target.value)} />
        <Field label="Theme color" type="color" value={page.color} onChange={(e) => set('color', e.target.value)} />
        <Field label="Font" as="select" value={page.font} onChange={(e) => set('font', e.target.value)}><option>sans-serif</option><option>serif</option><option>monospace</option></Field>
        <ImageInput label="Page banner" value={page.banner} run={run} onChange={(url) => set('banner', url)} />
      </div>
      {page.sections.map((s, i) => (
        <div key={i} className="card space-y-2">
          <div className="flex flex-wrap items-center gap-2"><b className="mr-auto">{s.type}</b>
            <button className="btn-alt" disabled={!i} onClick={() => move(i, -1)}>Up</button>
            <button className="btn-alt" disabled={i === page.sections.length - 1} onClick={() => move(i, 1)}>Down</button>
            <button className="btn-alt text-red-700" onClick={() => confirm('Delete this section?') && set('sections', page.sections.filter((_, n) => n !== i))}>Delete</button>
          </div>
          <Field label="Title" value={s.title} onChange={(e) => edit(i, 'title', e.target.value)} />
          <Field label="Content" as="textarea" rows={4} value={s.content} onChange={(e) => edit(i, 'content', e.target.value)} />
          <ImageInput label="Section image" value={s.image} run={run} onChange={(url) => edit(i, 'image', url)} />
        </div>
      ))}
      <select className="input" value="" onChange={(e) => set('sections', [...page.sections, { type: e.target.value, title: e.target.value, content: '' }])}>
        <option value="">Add a section…</option>{SECTIONS.map((s) => <option key={s}>{s}</option>)}
      </select>
    </div>
  );
}
export function FormBuilder({ event, form, run }) {
  const [fields, setFields] = useState(form.fields.map((f) => ({ ...f, text: f.options.join(', ') })));
  const edit = (i, changes) => setFields(fields.map((f, n) => n === i ? { ...f, ...changes } : f));
  const save = () => run(() => api.put(`/events/${event._id}/form`, { fields: fields.map(({ text, ...f }) => ({ ...f, options: text.split(',').map((o) => o.trim()).filter(Boolean) })) }), 'Form saved');
  return (
    <div className="space-y-3">
      {fields.map((f, i) => {
        const fixed = ['name', 'email', 'phone'].includes(f.key);
        return (
          <div key={f.key} className="card flex flex-wrap items-center gap-2">
            <input aria-label="Field label" className="input !w-56" value={f.label} onChange={(e) => edit(i, { label: e.target.value })} />
            <select aria-label="Field type" className="input !w-32" disabled={fixed} value={f.type} onChange={(e) => edit(i, { type: e.target.value })}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select>
            {['select', 'radio', 'checkbox'].includes(f.type) && <input className="input !w-64" placeholder="Options, comma separated" value={f.text} onChange={(e) => edit(i, { text: e.target.value })} />}
            <label className="text-sm"><input type="checkbox" disabled={fixed} checked={f.required} onChange={(e) => edit(i, { required: e.target.checked })} /> Required</label>
            {!fixed && <button className="btn-alt ml-auto text-red-700" onClick={() => confirm('Remove this field?') && setFields(fields.filter((_, n) => n !== i))}>Remove</button>}
          </div>
        );
      })}
      <button className="btn-alt mr-2" onClick={() => setFields([...fields, { key: `custom_${Date.now()}`, label: 'New field', type: 'text', required: false, options: [], text: '' }])}>Add field</button>
      <button className="btn" onClick={save}>Save form</button>
    </div>
  );
}
