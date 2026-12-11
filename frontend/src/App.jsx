import { Routes, Route, Navigate, Outlet, Link, useNavigate } from 'react-router-dom';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Manage, { NewEvent } from './pages/Manage';
import Public from './pages/Public';

function Private() {
  const navigate = useNavigate();
  if (!localStorage.getItem('token')) return <Navigate to="/login" replace />;
  return (
    <div className="min-h-screen md:flex">
      <aside className="flex gap-4 bg-slate-900 p-4 text-sm text-white md:w-52 md:flex-col">
        <b className="mr-auto text-lg md:mr-0">Event Desk</b>
        <Link to="/dashboard">Dashboard</Link><Link to="/events/new">Create event</Link>
        <button className="text-left" onClick={() => { localStorage.removeItem('token'); navigate('/login'); }}>Log out</button>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-8"><Outlet /></main>
    </div>
  );
}
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Auth />} /><Route path="/signup" element={<Auth signup />} />
      <Route path="/event/:slug" element={<main className="mx-auto max-w-4xl p-4"><Public /></main>} />
      <Route element={<Private />}><Route path="/dashboard" element={<Dashboard />} /><Route path="/events/new" element={<NewEvent />} /><Route path="/events/:id" element={<Manage />} /></Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
