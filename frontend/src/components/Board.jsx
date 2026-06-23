import React from 'react';
import {
  DndContext,
  useSensor,
  useSensors,
  PointerSensor,
  TouchSensor,
} from '@dnd-kit/core';
import Column from './Column';

export default function Board({ tasks, onTaskStatusChange, onEditTask, onDeleteTask, isAdmin, currentUser }) {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 250, tolerance: 5 },
    })
  );

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (!over) return;

    const taskId = active.id;
    const targetStatus = over.id; // "To Do", "In Progress", "Blocked", or "Done"

    const task = tasks.find((t) => String(t.id) === String(taskId));
    if (task && task.status !== targetStatus) {
      onTaskStatusChange(Number(taskId), targetStatus);
    }
  };

  const columns = [
    { id: 'To Do',       title: 'To Do' },
    { id: 'In Progress', title: 'In Progress' },
    { id: 'Blocked',     title: 'Blocked' },
    { id: 'Done',        title: 'Done' },
  ];

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-start">
        {columns.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.id);
          return (
            <Column
              key={col.id}
              id={col.id}
              title={col.title}
              tasks={colTasks}
              onEdit={onEditTask}
              onDelete={onDeleteTask}
              isAdmin={isAdmin}
              currentUser={currentUser}
            />
          );
        })}
      </div>
    </DndContext>
  );
}
