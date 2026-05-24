import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowRight } from 'lucide-react';

import Input from '@/components/ui/Input';
import { authApi } from '@/api/auth';
import { apiError } from '@/api/axios';
import { useAuthStore } from '@/store/authStore';

export default function Register() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);

  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);

  const onChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.register(form);
      const { user, token } = res.data.data;
      setAuth({ user, token });
      toast.success(`Welcome, ${user.name.split(' ')[0]}`);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast.error(apiError(err, 'Registration failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <p className="eyebrow-paper mb-3">§ Sign up / New reader</p>
      <h1 className="font-display text-4xl text-ink-900 leading-[1.05] letterpress">
        Start writing<span className="text-marigold-600">.</span>
      </h1>
      <p className="mt-3 text-ink-600 text-[15px]">
        Make a workspace. Invite three people. Be in a flow by lunch.
      </p>

      <form onSubmit={onSubmit} className="mt-8 space-y-6">
        <Input
          paper
          label="Full name"
          name="name"
          placeholder="Jane Doe"
          autoComplete="name"
          value={form.name}
          onChange={onChange}
          required
        />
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
          placeholder="At least 8 characters"
          autoComplete="new-password"
          value={form.password}
          onChange={onChange}
          minLength={8}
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
            {loading ? 'Setting the type…' : 'Open my workspace'}
          </span>
          <ArrowRight
            className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
            strokeWidth={2.25}
          />
        </button>
      </form>

      <div className="mt-8 pt-6 border-t border-ink-900/15">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-500">
          Already registered?{' '}
          <Link to="/login" className="text-marigold-600 hover:text-marigold-500">
            Sign in →
          </Link>
        </p>
      </div>
    </div>
  );
}
