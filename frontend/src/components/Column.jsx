import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import TaskCard from './TaskCard';

export default function Column({ id, title, tasks, onEdit, onDelete, isAdmin, currentUser }) {
  const { setNodeRef, isOver } = useDroppable({ id });

  const columnColors = {
    'To Do':      'border-t-slate-400 bg-slate-100/40 dark:bg-slate-800/10 dark:border-t-slate-500',
    'In Progress':'border-t-primary bg-primary/5 dark:bg-primary/5 dark:border-t-primary',
    'Blocked':    'border-t-danger bg-danger/5 dark:bg-danger/5 dark:border-t-danger',
    'Done':       'border-t-success bg-success/5 dark:bg-success/5 dark:border-t-success',
  };

  const badgeColors = {
    'To Do':      'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300',
    'In Progress':'bg-primary/20 text-primary-dark dark:text-primary',
    'Blocked':    'bg-danger/20 text-danger-dark dark:text-danger',
    'Done':       'bg-success/20 text-success-dark dark:text-success',
  };

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col h-full min-h-[500px] p-4 rounded-kanban border-t-4 border border-border-light dark:border-border-dark ${
        columnColors[id] || columnColors['To Do']
      } transition-colors duration-200 ${
        isOver ? 'bg-slate-100/80 dark:bg-slate-800/30 border-dashed border-primary' : ''
      }`}
    >
      {/* Column Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-sm uppercase tracking-wider text-txt-light dark:text-txt-dark flex items-center gap-2">
          {title}
          <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full ${badgeColors[id] || badgeColors['To Do']}`}>
            {tasks.length}
          </span>
        </h3>
      </div>

      {/* Task Cards */}
      <div className="flex flex-col gap-4 overflow-y-auto max-h-[calc(100vh-320px)] pr-1">
        {tasks.length > 0 ? (
          tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onEdit={onEdit}
              onDelete={onDelete}
              isAdmin={isAdmin}
              currentUser={currentUser}
            />
          ))
        ) : (
          <div className="flex flex-col items-center justify-center py-10 px-4 border border-dashed border-border-light dark:border-border-dark rounded-kanban text-txt-muted dark:text-txt-mutedDark text-xs italic">
            No tasks in this stage
          </div>
        )}
      </div>
    </div>
  );
}
