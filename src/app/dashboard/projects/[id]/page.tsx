'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { TaskCard, Task } from '@/components/TaskCard';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import Link from 'next/link';
import styles from './project.module.css';

interface Project {
  id: number;
  name: string;
  description: string | null;
  color: string;
}

export default function ProjectPage() {
  const router = useRouter();
  const params = useParams();
  const projectId = params.id as string;

  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    priority: 'medium' as Task['priority'],
    due_date: '',
  });

  const getToken = () => sessionStorage.getItem('access_token');

  const authFetch = useCallback(async (url: string, options: RequestInit = {}) => {
    const token = getToken();
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });
    if (res.status === 401) {
      const refreshRes = await fetch('/api/auth/refresh', { method: 'POST' });
      if (!refreshRes.ok) { router.push('/login'); throw new Error('Session expired'); }
      const { accessToken } = await refreshRes.json();
      sessionStorage.setItem('access_token', accessToken);
      return fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
          ...options.headers,
        },
      });
    }
    return res;
  }, [router]);

  useEffect(() => {
    if (!getToken()) { router.push('/login'); return; }

    Promise.all([
      authFetch(`/api/projects/${projectId}`).then(r => r.json()),
      authFetch(`/api/projects/${projectId}/tasks`).then(r => r.json()),
    ])
      .then(([projectData, tasksData]) => {
        if (!projectData.project) { router.push('/dashboard'); return; }
        setProject(projectData.project);
        setTasks(tasksData.tasks ?? []);
      })
      .catch(() => setError('Failed to load project'))
      .finally(() => setLoading(false));
  }, [authFetch, projectId, router]);

  async function handleCreateTask(e: React.FormEvent) {
    e.preventDefault();
    if (!newTask.title.trim()) return;
    setCreating(true);

    try {
      const res = await authFetch(`/api/projects/${projectId}/tasks`, {
        method: 'POST',
        body: JSON.stringify({
          title: newTask.title,
          description: newTask.description || undefined,
          priority: newTask.priority,
          due_date: newTask.due_date ? new Date(newTask.due_date).toISOString() : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setTasks(prev => [data.task, ...prev]);
      setNewTask({ title: '', description: '', priority: 'medium', due_date: '' });
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create task');
    } finally {
      setCreating(false);
    }
  }

  async function handleUpdateTask(id: number, data: Partial<Task>) {
    try {
      const res = await authFetch(`/api/tasks/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      });
      const updated = await res.json();
      setTasks(prev => prev.map(t => (t.id === id ? updated.task : t)));
    } catch {
      setError('Failed to update task');
    }
  }

  async function handleDeleteTask(id: number) {
    try {
      await authFetch(`/api/tasks/${id}`, { method: 'DELETE' });
      setTasks(prev => prev.filter(t => t.id !== id));
    } catch {
      setError('Failed to delete task');
    }
  }

  const grouped = {
    todo: tasks.filter(t => t.status === 'todo'),
    in_progress: tasks.filter(t => t.status === 'in_progress'),
    done: tasks.filter(t => t.status === 'done'),
  };

  if (loading) return <div className={styles.loading}>Loading project…</div>;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Link href="/dashboard" className={styles.back}>← Projects</Link>
        <div className={styles.projectInfo}>
          {project && (
            <span className={styles.colorDot} style={{ backgroundColor: project.color }} />
          )}
          <h1 className={styles.projectName}>{project?.name ?? 'Project'}</h1>
        </div>
        <Button size="sm" onClick={() => setShowForm(v => !v)}>
          {showForm ? 'Cancel' : '+ New Task'}
        </Button>
      </header>

      <main className={styles.main}>
        {error && <div className={styles.error}>{error}</div>}

        {showForm && (
          <form onSubmit={handleCreateTask} className={styles.form}>
            <Input
              label="Task Title"
              value={newTask.title}
              onChange={e => setNewTask(p => ({ ...p, title: e.target.value }))}
              placeholder="What needs to be done?"
              required
            />
            <Input
              label="Description (optional)"
              value={newTask.description}
              onChange={e => setNewTask(p => ({ ...p, description: e.target.value }))}
              placeholder="Add more detail…"
            />
            <div className={styles.formRow}>
              <div className={styles.field}>
                <label className={styles.label}>Priority</label>
                <select
                  className={styles.select}
                  value={newTask.priority}
                  onChange={e => setNewTask(p => ({ ...p, priority: e.target.value as Task['priority'] }))}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <Input
                label="Due Date (optional)"
                type="date"
                value={newTask.due_date}
                onChange={e => setNewTask(p => ({ ...p, due_date: e.target.value }))}
              />
            </div>
            <Button type="submit" loading={creating}>Create Task</Button>
          </form>
        )}

        <div className={styles.columns}>
          {(Object.entries(grouped) as [Task['status'], Task[]][]).map(([status, columnTasks]) => (
            <div key={status} className={styles.column}>
              <div className={styles.columnHeader}>
                <span className={styles.columnTitle}>
                  {status === 'todo' ? 'To Do' : status === 'in_progress' ? 'In Progress' : 'Done'}
                </span>
                <span className={styles.columnCount}>{columnTasks.length}</span>
              </div>
              <div className={styles.columnCards}>
                {columnTasks.map(task => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onUpdate={handleUpdateTask}
                    onDelete={handleDeleteTask}
                  />
                ))}
                {columnTasks.length === 0 && (
                  <div className={styles.emptyColumn}>No tasks</div>
                )}
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}