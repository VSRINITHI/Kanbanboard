import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Mail, Lock, User, UserPlus, AlertCircle, ClipboardCheck } from 'lucide-react';

export default function Register({ onSwitchToLogin }) {
  const { login } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      setError('Please fill in all fields');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      // 1. Call Register
      const registerRes = await fetch('http://localhost:8000/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
        }),
      });

      if (!registerRes.ok) {
        const errData = await registerRes.json().catch(() => ({}));
        throw new Error(errData.detail || 'Registration failed');
      }

      setSuccessMsg('Account created! Logging in...');

      // 2. Auto Login
      const loginData = new URLSearchParams();
      loginData.append('username', email.trim());
      loginData.append('password', password);

      const loginRes = await fetch('http://localhost:8000/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: loginData.toString(),
      });

      if (!loginRes.ok) {
        throw new Error('Auto-login failed. Please sign in manually.');
      }

      const data = await loginRes.json();
      // Wait a moment for success animation feel
      setTimeout(() => {
        login(data.access_token);
      }, 800);

    } catch (err) {
      console.error(err);
      setError(err.message || 'Server connection failed.');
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
            Create an Account
          </h2>
          <p className="text-xs mt-1 text-txt-muted dark:text-txt-mutedDark">
            Join KanbanFlow today
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 relative">
          {error && (
            <div className="flex items-center gap-2 p-3 text-xs bg-danger/10 text-danger rounded-kanban border border-danger/20 font-medium">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="flex items-center gap-2 p-3 text-xs bg-success/10 text-success rounded-kanban border border-success/20 font-medium animate-pulse">
              <ClipboardCheck className="w-4 h-4 flex-shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Name */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-txt-muted dark:text-txt-mutedDark mb-1.5">
              Full Name
            </label>
            <div className="relative">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="John Doe"
                className="w-full pl-10 pr-4 py-2.5 rounded-kanban border border-border-light dark:border-border-dark bg-slate-50 dark:bg-slate-900/50 text-txt-light dark:text-txt-dark focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm transition-all"
              />
              <User className="absolute left-3.5 top-3 w-4.5 h-4.5 text-txt-muted" />
            </div>
          </div>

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
                placeholder="Min 6 characters"
                className="w-full pl-10 pr-4 py-2.5 rounded-kanban border border-border-light dark:border-border-dark bg-slate-50 dark:bg-slate-900/50 text-txt-light dark:text-txt-dark focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm transition-all"
              />
              <Lock className="absolute left-3.5 top-3 w-4.5 h-4.5 text-txt-muted" />
            </div>
          </div>

          {/* Confirm Password */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-txt-muted dark:text-txt-mutedDark mb-1.5">
              Confirm Password
            </label>
            <div className="relative">
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat password"
                className="w-full pl-10 pr-4 py-2.5 rounded-kanban border border-border-light dark:border-border-dark bg-slate-50 dark:bg-slate-900/50 text-txt-light dark:text-txt-dark focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm transition-all"
              />
              <Lock className="absolute left-3.5 top-3 w-4.5 h-4.5 text-txt-muted" />
            </div>
          </div>

          {/* Register Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-kanban bg-primary hover:bg-primary-hover text-white font-semibold text-sm shadow-md hover:shadow-lg transition-all mt-6 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <>
                <UserPlus className="w-4.5 h-4.5" />
                <span>Create Account</span>
              </>
            )}
          </button>
        </form>

        {/* Footer Switching */}
        <div className="mt-6 text-center text-xs text-txt-muted dark:text-txt-mutedDark relative">
          Already have an account?{' '}
          <button
            onClick={onSwitchToLogin}
            className="text-primary font-bold hover:underline hover:text-primary-hover transition-colors"
          >
            Sign In
          </button>
        </div>

      </div>
    </div>
  );
}
