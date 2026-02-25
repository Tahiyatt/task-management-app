'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import styles from './TaskCard.module.css';

export interface Task {
  id: number;
  title: string;
  description: string | null;
  status: 'todo' | 'in_progress' | 'done';
  priority: 'low' | 'medium' | 'high';
  due_date: string | null;
  created_at: string;
}

interface TaskCardProps {
  task: Task;
  onUpdate: (id: number, data: Partial<Task>) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

const STATUS_LABELS: Record<Task['status'], string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  done: 'Done',
};

const PRIORITY_LABELS: Record<Task['priority'], string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

const NEXT_STATUS: Record<Task['status'], Task['status']> = {
  todo: 'in_progress',
  in_progress: 'done',
  done: 'todo',
};

export function TaskCard({ task, onUpdate, onDelete }: TaskCardProps) {
  const [loading, setLoading] = useState(false);

  async function handleStatusToggle() {
    setLoading(true);
    await onUpdate(task.id, { status: NEXT_STATUS[task.status] });
    setLoading(false);
  }

  async function handleDelete() {
    if (!confirm(`Delete "${task.title}"?`)) return;
    setLoading(true);
    await onDelete(task.id);
    setLoading(false);
  }

  const isOverdue =
    task.due_date &&
    task.status !== 'done' &&
    new Date(task.due_date) < new Date();

  return (
    <div className={[styles.card, styles[task.status]].join(' ')}>
      <div className={styles.top}>
        <div className={styles.badges}>
          <span className={[styles.priority, styles[`priority_${task.priority}`]].join(' ')}>
            {PRIORITY_LABELS[task.priority]}
          </span>
          <span className={styles.status}>{STATUS_LABELS[task.status]}</span>
        </div>
        <Button variant="ghost" size="sm" onClick={handleDelete} disabled={loading}>
          ✕
        </Button>
      </div>

      <h3 className={styles.title}>{task.title}</h3>

      {task.description && (
        <p className={styles.description}>{task.description}</p>
      )}

      {task.due_date && (
        <p className={[styles.dueDate, isOverdue ? styles.overdue : ''].join(' ')}>
          {isOverdue ? '⚠ Overdue · ' : ''}
          Due {new Date(task.due_date).toLocaleDateString()}
        </p>
      )}

      <Button
        variant="secondary"
        size="sm"
        onClick={handleStatusToggle}
        loading={loading}
        style={{ marginTop: 'auto' }}
      >
        {task.status === 'done' ? 'Reopen' : 'Advance →'}
      </Button>
    </div>
  );
}