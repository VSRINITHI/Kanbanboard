import React from 'react';
import { ClipboardList, PlayCircle, CheckCircle, ShieldAlert, AlertCircle, LayoutGrid, BarChart3, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Dashboard({ tasks, activeTab, onTabChange }) {
  const { isAdmin, user } = useAuth();

  // ── Admin stats (all tasks) ──────────────────────────────────────
  const total = tasks.length;
  const active = tasks.filter(t => t.status === 'In Progress').length;
  const completed = tasks.filter(t => t.status === 'Done').length;
  const blocked = tasks.filter(t => t.status === 'Blocked').length;
  const pending = tasks.filter(t => t.status === 'To Do').length;

  const getOverdueCount = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return tasks.filter(t => {
      if (!t.due_date || t.status === 'Done') return false;
      return new Date(t.due_date + 'T00:00:00') < today;
    }).length;
  };
  const overdue = getOverdueCount();

  // ── Admin dashboard cards ─────────────────────────────────────────
  const adminStats = [
    { id: 'total-tasks',    title: 'Total Tasks',    value: total,     icon: ClipboardList, color: 'border-primary bg-primary/5 text-primary dark:bg-primary/10' },
    { id: 'active-tasks',   title: 'In Progress',    value: active,    icon: PlayCircle,    color: 'border-blue-500 bg-blue-500/5 text-blue-500 dark:bg-blue-500/10' },
    { id: 'completed-tasks',title: 'Completed',      value: completed, icon: CheckCircle,   color: 'border-success bg-success/5 text-success dark:bg-success/10' },
    { id: 'blocked-tasks',  title: 'Blocked',        value: blocked,   icon: ShieldAlert,   color: 'border-warning bg-warning/5 text-warning dark:bg-warning/10' },
    { id: 'overdue-tasks',  title: 'Overdue',        value: overdue,   icon: AlertCircle,   color: 'border-danger bg-danger/5 text-danger dark:bg-danger/10', animate: overdue > 0 ? 'animate-pulse' : '' },
  ];

  // ── User dashboard cards (own tasks only) ─────────────────────────
  const myTotal     = tasks.length;
  const myActive    = tasks.filter(t => t.status === 'In Progress').length;
  const myCompleted = tasks.filter(t => t.status === 'Done').length;
  const myPending   = tasks.filter(t => t.status === 'To Do').length;

  const userStats = [
    { id: 'my-tasks',           title: 'My Tasks',        value: myTotal,     icon: ClipboardList, color: 'border-primary bg-primary/5 text-primary dark:bg-primary/10' },
    { id: 'my-active-tasks',    title: 'In Progress',     value: myActive,    icon: PlayCircle,    color: 'border-blue-500 bg-blue-500/5 text-blue-500 dark:bg-blue-500/10' },
    { id: 'my-completed-tasks', title: 'Completed',       value: myCompleted, icon: CheckCircle,   color: 'border-success bg-success/5 text-success dark:bg-success/10' },
    { id: 'my-pending-tasks',   title: 'Pending (To Do)', value: myPending,   icon: AlertCircle,   color: 'border-warning bg-warning/5 text-warning dark:bg-warning/10' },
  ];

  const stats = isAdmin ? adminStats : userStats;

  return (
    <div className="space-y-6 mb-8">
      {/* Metrics Row */}
      <section className={`grid gap-4 ${isAdmin ? 'grid-cols-2 md:grid-cols-5' : 'grid-cols-2 md:grid-cols-4'}`}>
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.id}
              id={stat.id}
              className={`flex items-center justify-between p-4 bg-card-light dark:bg-card-dark rounded-kanban border-l-4 ${stat.color} shadow-kanban hover:shadow-kanban-hover hover:-translate-y-0.5 transition-all duration-300 ${stat.animate || ''}`}
            >
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-txt-muted dark:text-txt-mutedDark">
                  {stat.title}
                </p>
                <h3 className="text-2xl font-bold mt-0.5 text-txt-light dark:text-txt-dark">
                  {stat.value}
                </h3>
              </div>
              <div className="p-2 rounded-full bg-white/40 dark:bg-black/10">
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </section>

      {/* Role chip */}
      <div className="flex items-center gap-2">
        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
          isAdmin
            ? 'bg-warning/15 text-warning border border-warning/30'
            : 'bg-primary/10 text-primary border border-primary/20'
        }`}>
          {isAdmin ? '👑 Admin' : '👤 User'}
          <span className="font-normal opacity-70">— {user?.name}</span>
        </span>
      </div>

      {/* Tabs Switcher */}
      <div className="flex border-b border-border-light dark:border-border-dark">
        <button
          id="tab-board"
          onClick={() => onTabChange('board')}
          className={`flex items-center gap-2 px-5 py-3 border-b-2 text-sm font-semibold transition-all ${
            activeTab === 'board'
              ? 'border-primary text-primary'
              : 'border-transparent text-txt-muted dark:text-txt-mutedDark hover:text-txt-light dark:hover:text-txt-dark'
          }`}
        >
          <LayoutGrid className="w-4 h-4" />
          <span>{isAdmin ? 'Kanban Board' : 'My Tasks'}</span>
        </button>

        {/* Analytics — admin only */}
        {isAdmin && (
          <button
            id="tab-analytics"
            onClick={() => onTabChange('analytics')}
            className={`flex items-center gap-2 px-5 py-3 border-b-2 text-sm font-semibold transition-all ${
              activeTab === 'analytics'
                ? 'border-primary text-primary'
                : 'border-transparent text-txt-muted dark:text-txt-mutedDark hover:text-txt-light dark:hover:text-txt-dark'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Analytics</span>
          </button>
        )}

        {/* User Management — admin only */}
        {isAdmin && (
          <button
            id="tab-users"
            onClick={() => onTabChange('users')}
            className={`flex items-center gap-2 px-5 py-3 border-b-2 text-sm font-semibold transition-all ${
              activeTab === 'users'
                ? 'border-primary text-primary'
                : 'border-transparent text-txt-muted dark:text-txt-mutedDark hover:text-txt-light dark:hover:text-txt-dark'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>User Management</span>
          </button>
        )}
      </div>
    </div>
  );
}
