import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Users, Shield, ShieldOff, Trash2, RefreshCw,
  AlertCircle, Crown, UserCheck, Mail, Calendar,
  ChevronUp, ChevronDown,
} from 'lucide-react';

const API_BASE = 'http://localhost:8000';

export default function UserManagement() {
  const { token, user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(null); // user_id being acted on

  const fetchUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/users`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch users');
      setUsers(await res.json());
    } catch (err) {
      setError('Could not load users from server.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [token]);

  const handleRoleToggle = async (targetUser) => {
    const newRole = targetUser.role === 'admin' ? 'user' : 'admin';
    const label = newRole === 'admin' ? 'promote' : 'demote';
    if (!window.confirm(`${label.charAt(0).toUpperCase() + label.slice(1)} "${targetUser.name}" to ${newRole}?`)) return;

    setActionLoading(targetUser.id);
    try {
      const res = await fetch(`${API_BASE}/users/${targetUser.id}/role`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ role: newRole }),
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody?.detail || 'Role update failed');
      }
      await fetchUsers();
    } catch (err) {
      alert(`Error: ${err.message}`);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (targetUser) => {
    if (!window.confirm(`Permanently delete user "${targetUser.name}"? This will also reassign their tasks.`)) return;

    setActionLoading(targetUser.id);
    try {
      const res = await fetch(`${API_BASE}/users/${targetUser.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody?.detail || 'Delete failed');
      }
      setUsers((prev) => prev.filter((u) => u.id !== targetUser.id));
    } catch (err) {
      alert(`Error: ${err.message}`);
    } finally {
      setActionLoading(null);
    }
  };

  const formatDate = (dt) => {
    if (!dt) return '—';
    return new Date(dt).toLocaleDateString(undefined, {
      month: 'short', day: 'numeric', year: 'numeric',
    });
  };

  const adminCount = users.filter((u) => u.role === 'admin').length;
  const userCount = users.filter((u) => u.role === 'user').length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-txt-light dark:text-txt-dark flex items-center gap-2">
            <Users className="w-5 h-5 text-primary" />
            User Management
          </h2>
          <p className="text-xs text-txt-muted dark:text-txt-mutedDark mt-0.5">
            Manage roles and access for all registered users
          </p>
        </div>
        <button
          onClick={fetchUsers}
          className="flex items-center gap-1.5 px-4 py-2 border border-border-light dark:border-border-dark text-txt-muted hover:text-txt-light dark:hover:text-txt-dark rounded-kanban hover:bg-slate-100 dark:hover:bg-slate-800 transition-all text-xs font-medium"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="flex items-center justify-between p-4 bg-card-light dark:bg-card-dark border-l-4 border-primary rounded-kanban shadow-kanban">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-txt-muted dark:text-txt-mutedDark">Total Users</p>
            <h3 className="text-2xl font-bold mt-0.5 text-txt-light dark:text-txt-dark">{users.length}</h3>
          </div>
          <div className="p-2 rounded-full bg-primary/10"><Users className="w-5 h-5 text-primary" /></div>
        </div>
        <div className="flex items-center justify-between p-4 bg-card-light dark:bg-card-dark border-l-4 border-warning rounded-kanban shadow-kanban">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-txt-muted dark:text-txt-mutedDark">Admins</p>
            <h3 className="text-2xl font-bold mt-0.5 text-txt-light dark:text-txt-dark">{adminCount}</h3>
          </div>
          <div className="p-2 rounded-full bg-warning/10"><Crown className="w-5 h-5 text-warning" /></div>
        </div>
        <div className="flex items-center justify-between p-4 bg-card-light dark:bg-card-dark border-l-4 border-success rounded-kanban shadow-kanban">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-txt-muted dark:text-txt-mutedDark">Members</p>
            <h3 className="text-2xl font-bold mt-0.5 text-txt-light dark:text-txt-dark">{userCount}</h3>
          </div>
          <div className="p-2 rounded-full bg-success/10"><UserCheck className="w-5 h-5 text-success" /></div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 p-4 bg-danger/10 text-danger rounded-kanban border border-danger/20">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}

      {/* Table */}
      <div className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-kanban shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16 gap-3 text-txt-muted">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            <span className="text-sm font-medium">Loading users…</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border-light dark:border-border-dark bg-slate-50/60 dark:bg-slate-900/30">
                  <th className="text-left px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-txt-muted dark:text-txt-mutedDark">Name</th>
                  <th className="text-left px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-txt-muted dark:text-txt-mutedDark hidden md:table-cell">
                    <span className="flex items-center gap-1"><Mail className="w-3 h-3" /> Email</span>
                  </th>
                  <th className="text-left px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-txt-muted dark:text-txt-mutedDark">Role</th>
                  <th className="text-left px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-txt-muted dark:text-txt-mutedDark hidden lg:table-cell">
                    <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> Joined</span>
                  </th>
                  <th className="text-right px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-txt-muted dark:text-txt-mutedDark">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u, idx) => {
                  const isMe = u.id === currentUser?.id;
                  const isRootAdmin = u.email === 'admin@kanban.com';
                  const isBusy = actionLoading === u.id;
                  const isAdminRole = u.role === 'admin';

                  return (
                    <tr
                      key={u.id}
                      className={`border-b border-border-light/60 dark:border-border-dark/60 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/30 ${
                        isMe ? 'bg-primary/3' : ''
                      }`}
                    >
                      {/* Name */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white ${
                            isAdminRole ? 'bg-warning' : 'bg-primary'
                          }`}>
                            {u.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-txt-light dark:text-txt-dark">
                              {u.name}
                              {isMe && (
                                <span className="ml-1.5 text-[10px] font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded-full">You</span>
                              )}
                            </p>
                            <p className="text-xs text-txt-muted dark:text-txt-mutedDark md:hidden">{u.email}</p>
                          </div>
                        </div>
                      </td>

                      {/* Email */}
                      <td className="px-5 py-3.5 hidden md:table-cell text-txt-muted dark:text-txt-mutedDark text-xs">
                        {u.email}
                      </td>

                      {/* Role Badge */}
                      <td className="px-5 py-3.5">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          isAdminRole
                            ? 'bg-warning/15 text-warning border border-warning/30'
                            : 'bg-primary/10 text-primary border border-primary/20'
                        }`}>
                          {isAdminRole ? <Crown className="w-3 h-3" /> : <UserCheck className="w-3 h-3" />}
                          {isAdminRole ? 'Admin' : 'User'}
                        </span>
                      </td>

                      {/* Joined */}
                      <td className="px-5 py-3.5 hidden lg:table-cell text-xs text-txt-muted dark:text-txt-mutedDark">
                        {formatDate(u.created_at)}
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          {/* Role toggle */}
                          {!isRootAdmin && !isMe && (
                            <button
                              onClick={() => handleRoleToggle(u)}
                              disabled={isBusy}
                              title={isAdminRole ? 'Demote to User' : 'Promote to Admin'}
                              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-kanban text-xs font-semibold transition-all disabled:opacity-50 ${
                                isAdminRole
                                  ? 'bg-slate-100 dark:bg-slate-700 text-txt-muted hover:bg-danger/10 hover:text-danger'
                                  : 'bg-primary/10 text-primary hover:bg-primary/20'
                              }`}
                            >
                              {isBusy ? (
                                <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                              ) : isAdminRole ? (
                                <><ShieldOff className="w-3 h-3" /> Demote</>
                              ) : (
                                <><Shield className="w-3 h-3" /> Promote</>
                              )}
                            </button>
                          )}

                          {/* Delete */}
                          {!isRootAdmin && !isMe && (
                            <button
                              onClick={() => handleDelete(u)}
                              disabled={isBusy}
                              title="Delete user"
                              className="p-1.5 rounded-full text-txt-muted hover:text-danger hover:bg-danger/10 transition-all disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Protected indicator */}
                          {(isRootAdmin || isMe) && (
                            <span className="text-[10px] text-txt-muted italic px-2">
                              {isRootAdmin ? '🔒 Protected' : ''}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {users.length === 0 && !loading && (
              <div className="flex flex-col items-center py-12 gap-2 text-txt-muted">
                <Users className="w-8 h-8 opacity-40" />
                <p className="text-sm">No users found</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
