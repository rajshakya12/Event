import { Link } from 'react-router-dom';
import { useLoad } from '../components/ui';
export default function Dashboard() {
  const { data, error } = useLoad('/dashboard');
  const org = useLoad('/auth/me').data;
  if (error) return <p className="text-red-700">{error}</p>;
  if (!data) return <p>Loading dashboard…</p>;
  const list = (title, events) => (
    <section><h2 className="mb-2 font-semibold">{title}</h2>
      {!events.length && <p className="card text-sm text-slate-500">No events here yet.</p>}
      <div className="grid gap-3 sm:grid-cols-2">{events.map((e) => (
        <Link key={e._id} to={`/events/${e._id}`} className="card"><b>{e.name}</b><p className="text-sm">{new Date(e.date).toLocaleDateString()}, {e.status}, {e.registeredCount}/{e.capacity} seats</p></Link>
      ))}</div>
    </section>
  );
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        {org?.logo && <img src={org.logo} alt="" className="h-12 w-12 rounded object-cover" />}
        <div className="mr-auto"><h1 className="text-2xl font-bold">{org?.name}</h1><p className="text-sm">{org?.email}, {org?.phone}</p><p className="text-sm text-slate-500">{org?.description}</p></div>
        <Link to="/events/new" className="btn">Create event</Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">{[['Total events', data.totalEvents], ['Active events', data.activeEvents], ['Total registrations', data.totalRegistrations]].map(([label, n]) => (
        <div key={label} className="card"><p className="text-sm text-slate-500">{label}</p><p className="text-3xl font-bold">{n}</p></div>
      ))}</div>
      {list('Upcoming events', data.upcoming)}{list('Past events', data.past)}
      <section className="card"><h2 className="font-semibold">Recent registrations</h2>
        {!data.recent.length && <p className="text-sm text-slate-500">No registrations yet.</p>}
        {data.recent.map((r) => <p key={r._id} className="border-t py-2 text-sm">{r.name} registered for {r.event?.name}</p>)}
      </section>
    </div>
  );
}
