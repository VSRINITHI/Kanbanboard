import React, { useState, useEffect } from 'react';
import { X, Calendar, AlertCircle, User, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function TaskModal({ isOpen, onClose, onSubmit, task, users = [] }) {
  const { isAdmin } = useAuth();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [status, setStatus] = useState('To Do');
  const [dueDate, setDueDate] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [error, setError] = useState('');

  // Populate form fields when modal opens / editing task changes
  useEffect(() => {
    if (task) {
      setTitle(task.title || '');
      setDescription(task.description || '');
      setPriority(task.priority || 'Medium');
      setStatus(task.status || 'To Do');
      setDueDate(task.due_date || '');
      const aId = task.assignee ? task.assignee.id : (task.assignee_id || '');
      setAssigneeId(aId);
    } else {
      setTitle('');
      setDescription('');
      setPriority('Medium');
      setStatus('To Do');
      setDueDate('');
      setAssigneeId('');
    }
    setError('');
  }, [task, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();

    if (isAdmin && !title.trim()) {
      setError('Task Title is required');
      return;
    }

    if (isAdmin) {
      // Admin submits the full payload
      onSubmit({
        title: title.trim(),
        description: description.trim() || null,
        priority,
        status,
        due_date: dueDate || null,
        assignee_id: assigneeId ? Number(assigneeId) : null,
      });
    } else {
      // Regular user: only status is editable
      onSubmit({ status });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div
        className="w-full max-w-lg bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-kanban shadow-2xl overflow-hidden transform scale-100 transition-all duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border-light dark:border-border-dark">
          <div>
            <h3 className="text-xl font-bold text-txt-light dark:text-txt-dark">
              {task ? (isAdmin ? 'Edit Task' : 'Update Task Status') : 'Create New Task'}
            </h3>
            {!isAdmin && task && (
              <p className="text-xs text-txt-muted dark:text-txt-mutedDark mt-0.5 flex items-center gap-1">
                <Lock className="w-3 h-3" />
                You can only update the status of this task
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-txt-muted hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-txt-light dark:hover:text-txt-dark transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 text-xs bg-danger/10 text-danger rounded-kanban border border-danger/20 font-medium">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}

          {/* ── Admin-only fields ───────────────────────────────── */}
          {isAdmin && (
            <>
              {/* Title */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-txt-muted dark:text-txt-mutedDark mb-1.5">
                  Title <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Design API schemas"
                  className="w-full px-4 py-2.5 rounded-kanban border border-border-light dark:border-border-dark bg-slate-50 dark:bg-slate-900/50 text-txt-light dark:text-txt-dark focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-txt-muted dark:text-txt-mutedDark mb-1.5">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Provide a brief task description..."
                  rows={3}
                  className="w-full px-4 py-2.5 rounded-kanban border border-border-light dark:border-border-dark bg-slate-50 dark:bg-slate-900/50 text-txt-light dark:text-txt-dark focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all resize-none"
                />
              </div>

              {/* Assignee */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-txt-muted dark:text-txt-mutedDark mb-1.5 flex items-center gap-1">
                  <User className="w-3.5 h-3.5" />
                  <span>Assignee</span>
                </label>
                <select
                  value={assigneeId}
                  onChange={(e) => setAssigneeId(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-kanban border border-border-light dark:border-border-dark bg-slate-50 dark:bg-slate-900/50 text-txt-light dark:text-txt-dark focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                >
                  <option value="">Unassigned</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.email})
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          {/* ── Non-admin: read-only task info ─────────────────── */}
          {!isAdmin && task && (
            <div className="space-y-3 p-4 bg-slate-50 dark:bg-slate-900/30 rounded-kanban border border-border-light dark:border-border-dark">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-txt-muted dark:text-txt-mutedDark mb-0.5">Task</p>
                <p className="font-semibold text-txt-light dark:text-txt-dark">{task.title}</p>
              </div>
              {task.description && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-txt-muted dark:text-txt-mutedDark mb-0.5">Description</p>
                  <p className="text-sm text-txt-muted dark:text-txt-mutedDark">{task.description}</p>
                </div>
              )}
              <div className="flex gap-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-txt-muted dark:text-txt-mutedDark mb-0.5">Priority</p>
                  <p className="text-sm font-semibold text-txt-light dark:text-txt-dark">{task.priority}</p>
                </div>
                {task.due_date && (
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-txt-muted dark:text-txt-mutedDark mb-0.5">Due</p>
                    <p className="text-sm text-txt-light dark:text-txt-dark">{task.due_date}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── Priority & Status (admin) or Status-only (user) ── */}
          {isAdmin ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Priority */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-txt-muted dark:text-txt-mutedDark mb-1.5">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-kanban border border-border-light dark:border-border-dark bg-slate-50 dark:bg-slate-900/50 text-txt-light dark:text-txt-dark focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical</option>
                </select>
              </div>

              {/* Status */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-txt-muted dark:text-txt-mutedDark mb-1.5">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-kanban border border-border-light dark:border-border-dark bg-slate-50 dark:bg-slate-900/50 text-txt-light dark:text-txt-dark focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                >
                  <option value="To Do">To Do</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Blocked">Blocked</option>
                  <option value="Done">Done</option>
                </select>
              </div>
            </div>
          ) : (
            /* User: status-only edit */
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-txt-muted dark:text-txt-mutedDark mb-1.5">
                Update Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-4 py-2.5 rounded-kanban border border-border-light dark:border-border-dark bg-slate-50 dark:bg-slate-900/50 text-txt-light dark:text-txt-dark focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
              >
                <option value="To Do">To Do</option>
                <option value="In Progress">In Progress</option>
                <option value="Blocked">Blocked</option>
                <option value="Done">Done</option>
              </select>
            </div>
          )}

          {/* Due Date — admin only */}
          {isAdmin && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-txt-muted dark:text-txt-mutedDark mb-1.5">
                Due Date
              </label>
              <div className="relative">
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-kanban border border-border-light dark:border-border-dark bg-slate-50 dark:bg-slate-900/50 text-txt-light dark:text-txt-dark focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                />
                <Calendar className="absolute left-3.5 top-3 w-4 h-4 text-txt-muted" />
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-border-light dark:border-border-dark mt-6">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-kanban border border-border-light dark:border-border-dark text-txt-light dark:text-txt-dark hover:bg-slate-100 dark:hover:bg-slate-800 transition-all font-medium text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-kanban bg-primary text-white hover:bg-primary-hover shadow-md hover:shadow-lg transition-all font-semibold text-sm"
            >
              {task
                ? (isAdmin ? 'Save Changes' : 'Update Status')
                : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
