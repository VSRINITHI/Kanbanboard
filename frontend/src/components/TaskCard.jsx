import React from 'react';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { Calendar, Edit, Trash2, AlertCircle, GripVertical, User, ShieldAlert } from 'lucide-react';

export default function TaskCard({ task, onEdit, onDelete, isAdmin, currentUser }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: String(task.id),
    data: { task },
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.3 : undefined,
  };

  const priorityColors = {
    Critical: 'bg-danger text-white border-danger-dark font-extrabold animate-pulse',
    High:     'bg-danger/10 text-danger border-danger/20 dark:bg-danger/20',
    Medium:   'bg-warning/10 text-warning border-warning/20 dark:bg-warning/20',
    Low:      'bg-primary/10 text-primary border-primary/20 dark:bg-primary/20',
  };

  const isOverdue = () => {
    if (!task.due_date || task.status === 'Done') return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return new Date(task.due_date + 'T00:00:00') < today;
  };

  const formatDueDate = (dateStr) => {
    if (!dateStr) return '';
    return new Date(dateStr + 'T00:00:00').toLocaleDateString(undefined, {
      month: 'short', day: 'numeric', year: 'numeric',
    });
  };

  const overdue    = isOverdue();
  const isBlocked  = task.status === 'Blocked';

  // Role-gated action visibility
  const isAssignedToMe = currentUser && task.assignee_id === currentUser.id;
  const canEdit   = isAdmin || isAssignedToMe;   // admin or own task
  const canDelete = isAdmin;                      // admin only

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group relative flex flex-col p-4 bg-card-light dark:bg-card-dark rounded-kanban border transition-all duration-200 select-none ${
        isBlocked
          ? 'border-dashed border-danger/60 bg-danger/5 dark:bg-danger/5 shadow-sm'
          : 'border-border-light dark:border-border-dark'
      } hover:shadow-kanban-hover ${
        isDragging ? 'cursor-grabbing z-50 shadow-2xl border-primary' : 'cursor-default'
      }`}
    >
      {/* Top Details & Badges */}
      <div className="flex items-center justify-between mb-3">
        <span
          className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border ${
            priorityColors[task.priority] || priorityColors.Medium
          }`}
        >
          {task.priority}
        </span>

        <div className="flex items-center gap-1.5">
          {isBlocked && (
            <span className="flex items-center gap-0.5 text-xs font-bold text-danger">
              <ShieldAlert className="w-3.5 h-3.5" />
              Blocked
            </span>
          )}
          {overdue && (
            <span className="flex items-center gap-0.5 text-xs font-semibold text-danger animate-pulse">
              <AlertCircle className="w-3.5 h-3.5" />
              Overdue
            </span>
          )}
          {/* Drag Handle */}
          <div
            {...attributes}
            {...listeners}
            className="p-1 rounded cursor-grab active:cursor-grabbing text-txt-muted hover:bg-slate-100 dark:hover:bg-slate-700"
            title="Drag task"
          >
            <GripVertical className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Task Info */}
      <div className="mb-4">
        <h4 className="font-bold text-base text-txt-light dark:text-txt-dark leading-snug group-hover:text-primary transition-colors duration-200">
          {task.title}
        </h4>
        {task.description && (
          <p className="text-xs mt-1 text-txt-muted dark:text-txt-mutedDark line-clamp-2">
            {task.description}
          </p>
        )}
      </div>

      {/* Assignee Badge */}
      <div className="mb-3">
        {task.assignee ? (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-txt-muted dark:text-txt-mutedDark border border-border-light/60 dark:border-border-dark/60">
            <User className="w-3 h-3 text-primary" />
            <span>{task.assignee.name}</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium text-slate-400 dark:text-slate-600 border border-dashed border-slate-300 dark:border-slate-800 italic">
            Unassigned
          </span>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between mt-auto pt-3 border-t border-border-light/60 dark:border-border-dark/60 text-xs">
        <div className="flex items-center gap-1 text-txt-muted dark:text-txt-mutedDark">
          {task.due_date ? (
            <>
              <Calendar className={`w-3.5 h-3.5 ${overdue ? 'text-danger' : ''}`} />
              <span className={overdue ? 'text-danger font-medium' : ''}>
                {formatDueDate(task.due_date)}
              </span>
            </>
          ) : (
            <span className="text-slate-400 dark:text-slate-600 italic">No due date</span>
          )}
        </div>

        {/* Action buttons — role-gated */}
        <div className="flex items-center gap-2">
          {canEdit && (
            <button
              onClick={() => onEdit(task)}
              className="p-1.5 rounded-full text-txt-muted dark:text-txt-mutedDark hover:bg-primary/10 hover:text-primary dark:hover:bg-primary/20 transition-all"
              title="Edit task"
            >
              <Edit className="w-3.5 h-3.5" />
            </button>
          )}
          {canDelete && (
            <button
              onClick={() => onDelete(task.id)}
              className="p-1.5 rounded-full text-txt-muted dark:text-txt-mutedDark hover:bg-danger/10 hover:text-danger dark:hover:bg-danger/20 transition-all"
              title="Delete task"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
