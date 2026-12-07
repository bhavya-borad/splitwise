import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const isLogin = mode === 'login';
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isLogin) await login(email, password);
      else await register(name, email, password);
      navigate('/');
    } catch (err) {
      setError(
        axios.isAxiosError(err)
          ? err.response?.data?.message || 'Something went wrong'
          : 'Something went wrong'
      );
    } finally {
      setLoading(false);
    }
  };

  const input = 'w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500';

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <form onSubmit={handleSubmit} className="w-full max-w-sm bg-white p-6 rounded-2xl shadow space-y-4">
        <h1 className="text-2xl font-bold text-gray-800">
          {isLogin ? 'Welcome back' : 'Create account'}
        </h1>

        {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg p-2">{error}</p>}

        {!isLogin && (
          <input className={input} placeholder="Name" value={name}
                 onChange={(e) => setName(e.target.value)} required />
        )}
        <input className={input} type="email" placeholder="Email" value={email}
               onChange={(e) => setEmail(e.target.value)} required />
        <input className={input} type="password" placeholder="Password" value={password}
               onChange={(e) => setPassword(e.target.value)} required minLength={6} />

        <button disabled={loading}
                className="w-full rounded-lg bg-emerald-600 py-2 font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
          {loading ? 'Please wait...' : isLogin ? 'Log in' : 'Sign up'}
        </button>

        <p className="text-sm text-gray-600 text-center">
          {isLogin ? 'New here? ' : 'Already have an account? '}
          <Link className="text-emerald-700 font-medium" to={isLogin ? '/register' : '/login'}>
            {isLogin ? 'Sign up' : 'Log in'}
          </Link>
        </p>
      </form>
    </div>
  );
}