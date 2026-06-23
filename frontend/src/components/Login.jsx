import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Mail, Lock, LogIn, AlertCircle, ClipboardCheck } from 'lucide-react';

export default function Login({ onSwitchToRegister }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!email.trim() || !password.trim()) {
      setError('Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      const formData = new URLSearchParams();
      formData.append('username', email.trim());
      formData.append('password', password.trim());

      const response = await fetch('http://localhost:8000/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData.toString(),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.detail || 'Incorrect email or password');
      }

      const data = await response.json();
      login(data.access_token);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Connection to authentication server failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg-light dark:bg-bg-dark px-4 py-12 transition-colors duration-200">
      <div className="w-full max-w-md p-8 bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-kanban shadow-2xl relative overflow-hidden">
        
        {/* Glow decoration */}
        <div className="absolute -top-10 -left-10 w-40 h-40 bg-primary/20 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-primary/10 rounded-full blur-3xl"></div>

        {/* Header */}
        <div className="flex flex-col items-center mb-8 relative">
          <div className="p-3 bg-primary rounded-kanban text-white mb-3 shadow-lg">
            <ClipboardCheck className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-extrabold text-txt-light dark:text-txt-dark">
            Welcome back to KanbanFlow
          </h2>
          <p className="text-xs mt-1 text-txt-muted dark:text-txt-mutedDark">
            Sign in to manage your board
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5 relative">
          {error && (
            <div className="flex items-center gap-2 p-3 text-xs bg-danger/10 text-danger rounded-kanban border border-danger/20 font-medium">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Email */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-txt-muted dark:text-txt-mutedDark mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-kanban border border-border-light dark:border-border-dark bg-slate-50 dark:bg-slate-900/50 text-txt-light dark:text-txt-dark focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm transition-all"
              />
              <Mail className="absolute left-3.5 top-3 w-4.5 h-4.5 text-txt-muted" />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-txt-muted dark:text-txt-mutedDark mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 rounded-kanban border border-border-light dark:border-border-dark bg-slate-50 dark:bg-slate-900/50 text-txt-light dark:text-txt-dark focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm transition-all"
              />
              <Lock className="absolute left-3.5 top-3 w-4.5 h-4.5 text-txt-muted" />
            </div>
          </div>

          {/* Login Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-kanban bg-primary hover:bg-primary-hover text-white font-semibold text-sm shadow-md hover:shadow-lg transition-all mt-6 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <>
                <LogIn className="w-4.5 h-4.5" />
                <span>Sign In</span>
              </>
            )}
          </button>
        </form>

        {/* Footer Switching */}
        <div className="mt-8 text-center text-xs text-txt-muted dark:text-txt-mutedDark relative">
          Don't have an account?{' '}
          <button
            onClick={onSwitchToRegister}
            className="text-primary font-bold hover:underline hover:text-primary-hover transition-colors"
          >
            Create an Account
          </button>
        </div>

      </div>
    </div>
  );
}
