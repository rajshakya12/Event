import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { Field, useAction } from '../components/ui';
export default function Auth({ signup }) {
  const navigate = useNavigate();
  const [run, toast] = useAction();
  const submit = (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    run(async () => {
      const { token } = await api.post(signup ? '/auth/register' : '/auth/login', signup ? form : Object.fromEntries(form));
      localStorage.setItem('token', token); navigate('/dashboard');
    });
  };
  return (
    <form key={String(signup)} onSubmit={submit} className="card mx-auto mt-12 max-w-md space-y-3">
      <h1 className="text-2xl font-bold">{signup ? 'Create your organization' : 'Log in'}</h1>
      {signup && <><Field label="Organization name" name="name" required /><Field label="Phone number" name="phone" pattern="\+?\d{7,15}" required /></>}
      <Field label="Email" name="email" type="email" required />
      <Field label="Password" name="password" type="password" minLength={signup ? 8 : undefined} required />
      {signup && <><Field label="Logo" name="logo" type="file" accept="image/png,image/jpeg,image/webp" /><Field label="Description" name="description" as="textarea" /></>}
      <button className="btn w-full">{signup ? 'Sign up' : 'Log in'}</button>
      <Link className="block text-center text-sm text-teal-700" to={signup ? '/login' : '/signup'}>{signup ? 'Have an account? Log in' : 'New here? Sign up'}</Link>
      {toast}
    </form>
  );
}
