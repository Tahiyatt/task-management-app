'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { ProjectList, Project } from '@/components/ProjectList';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import styles from './dashboard.module.css';

export default function DashboardPage() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [error, setError] = useState('');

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

    // Auto-refresh on 401
    if (res.status === 401) {
      const refreshRes = await fetch('/api/auth/refresh', { method: 'POST' });
      if (!refreshRes.ok) {
        router.push('/login');
        throw new Error('Session expired');
      }
      const { accessToken } = await refreshRes.json();
      sessionStorage.setItem('access_token', accessToken);
      // Retry original request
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

    authFetch('/api/projects')
      .then(r => r.json())
      .then(data => setProjects(data.projects ?? []))
      .catch(() => setError('Failed to load projects'))
      .finally(() => setLoading(false));
  }, [authFetch, router]);

  async function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    setCreating(true);

    try {
      const res = await authFetch('/api/projects', {
        method: 'POST',
        body: JSON.stringify({ name: newProjectName, description: newProjectDesc || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setProjects(prev => [data.project, ...prev]);
      setNewProjectName('');
      setNewProjectDesc('');
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create project');
    } finally {
      setCreating(false);
    }
  }

  async function handleDeleteProject(id: number) {
    try {
      await authFetch(`/api/projects/${id}`, { method: 'DELETE' });
      setProjects(prev => prev.filter(p => p.id !== id));
    } catch {
      setError('Failed to delete project');
    }
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    sessionStorage.removeItem('access_token');
    router.push('/login');
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.logo}>Task<span className={styles.accent}>Flow</span></h1>
        <Button variant="ghost" size="sm" onClick={handleLogout}>Sign Out</Button>
      </header>

      <main className={styles.main}>
        <div className={styles.titleRow}>
          <h2 className={styles.pageTitle}>Projects</h2>
          <Button size="sm" onClick={() => setShowForm(v => !v)}>
            {showForm ? 'Cancel' : '+ New Project'}
          </Button>
        </div>

        {error && <div className={styles.error}>{error}</div>}

        {showForm && (
          <form onSubmit={handleCreateProject} className={styles.form}>
            <Input
              label="Project Name"
              value={newProjectName}
              onChange={e => setNewProjectName(e.target.value)}
              placeholder="My Awesome Project"
              required
            />
            <Input
              label="Description (optional)"
              value={newProjectDesc}
              onChange={e => setNewProjectDesc(e.target.value)}
              placeholder="What's this project about?"
            />
            <Button type="submit" loading={creating}>Create Project</Button>
          </form>
        )}

        {loading ? (
          <div className={styles.loading}>Loading projects…</div>
        ) : (
          <ProjectList projects={projects} onDelete={handleDeleteProject} />
        )}
      </main>
    </div>
  );
}