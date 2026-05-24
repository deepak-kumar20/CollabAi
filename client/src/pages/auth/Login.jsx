import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowRight } from 'lucide-react';

import Input from '@/components/ui/Input';
import { authApi } from '@/api/auth';
import { apiError } from '@/api/axios';
import { useAuthStore } from '@/store/authStore';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const setAuth = useAuthStore((s) => s.setAuth);

  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  const onChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authApi.login(form);
      const { user, token } = res.data.data;
      setAuth({ user, token });
      toast.success(`Welcome back, ${user.name.split(' ')[0]}`);
      const redirectTo = location.state?.from?.pathname || '/dashboard';
      navigate(redirectTo, { replace: true });
    } catch (err) {
      toast.error(apiError(err, 'Login failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <p className="eyebrow-paper mb-3">§ Sign in / Returning</p>
      <h1 className="font-display text-4xl text-ink-900 leading-[1.05] letterpress">
        Welcome back<span className="text-marigold-600">.</span>
      </h1>
      <p className="mt-3 text-ink-600 text-[15px]">
        Pick up where you left the cursor.
      </p>

      <form onSubmit={onSubmit} className="mt-8 space-y-6">
        <Input
          paper
          label="Email"
          name="email"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          value={form.email}
          onChange={onChange}
          required
        />
        <Input
          paper
          label="Password"
          name="password"
          type="password"
          placeholder="••••••••"
          autoComplete="current-password"
          value={form.password}
          onChange={onChange}
          required
        />

        <button
          type="submit"
          disabled={loading}
          className="group w-full flex items-center justify-between gap-3
                     bg-ink-900 text-cream-50 px-5 py-3.5
                     hover:bg-ink-800 active:bg-ink-900 transition-colors
                     disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <span className="font-display text-lg">
            {loading ? 'Opening the studio…' : 'Continue'}
          </span>
          <ArrowRight
            className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
            strokeWidth={2.25}
          />
        </button>
      </form>

      <div className="mt-8 pt-6 border-t border-ink-900/15">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-500">
          New to CollabAI?{' '}
          <Link to="/register" className="text-marigold-600 hover:text-marigold-500">
            Create an account →
          </Link>
        </p>
      </div>
    </div>
  );
}
