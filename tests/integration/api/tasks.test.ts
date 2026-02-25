import { describe, it, expect } from 'vitest';
import { testApiHandler } from 'next-test-api-route-handler';
import * as registerHandler from '@/app/api/auth/register/route';
import * as projectsHandler from '@/app/api/projects/route';
import * as projectTasksHandler from '@/app/api/projects/[id]/tasks/route';
import * as taskHandler from '@/app/api/tasks/[id]/route';

async function setupUserAndProject(suffix: string) {
  let token = '';
  let projectId = 0;

  await testApiHandler({
    appHandler: registerHandler,
    test: async ({ fetch }) => {
      const res = await fetch({
        method: 'POST',
        body: JSON.stringify({
          email: `task${suffix}@example.com`,
          username: `taskuser${suffix}`,
          password: 'Password1',
        }),
      });
      token = (await res.json()).accessToken;
    },
  });

  await testApiHandler({
    appHandler: projectsHandler,
    test: async ({ fetch }) => {
      const res = await fetch({
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: 'Test Project' }),
      });
      projectId = (await res.json()).project.id;
    },
  });

  return { token, projectId };
}

describe('POST /api/projects/:id/tasks', () => {
  it('creates a task inside a project', async () => {
    const { token, projectId } = await setupUserAndProject('create');

    await testApiHandler({
      appHandler: projectTasksHandler,
      params: { id: String(projectId) },
      test: async ({ fetch }) => {
        const res = await fetch({
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({ title: 'My Task', priority: 'high' }),
        });
        expect(res.status).toBe(201);
        const data = await res.json();
        expect(data.task).toMatchObject({
          title: 'My Task',
          priority: 'high',
          status: 'todo',
          project_id: projectId,
        });
      },
    });
  });

  it('returns 400 when title is missing', async () => {
    const { token, projectId } = await setupUserAndProject('notable');

    await testApiHandler({
      appHandler: projectTasksHandler,
      params: { id: String(projectId) },
      test: async ({ fetch }) => {
        const res = await fetch({
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({ priority: 'low' }),
        });
        expect(res.status).toBe(400);
      },
    });
  });
});

describe('PATCH /api/tasks/:id', () => {
  it('updates task status', async () => {
    const { token, projectId } = await setupUserAndProject('update');
    let taskId = 0;

    await testApiHandler({
      appHandler: projectTasksHandler,
      params: { id: String(projectId) },
      test: async ({ fetch }) => {
        const res = await fetch({
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({ title: 'Update Me' }),
        });
        taskId = (await res.json()).task.id;
      },
    });

    await testApiHandler({
      appHandler: taskHandler,
      params: { id: String(taskId) },
      test: async ({ fetch }) => {
        const res = await fetch({
          method: 'PATCH',
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({ status: 'in_progress' }),
        });
        expect(res.status).toBe(200);
        const data = await res.json();
        expect(data.task.status).toBe('in_progress');
      },
    });
  });

  it('prevents updating another users task', async () => {
    const { token: token1, projectId } = await setupUserAndProject('owner2');
    const { token: token2 } = await setupUserAndProject('attacker2');
    let taskId = 0;

    await testApiHandler({
      appHandler: projectTasksHandler,
      params: { id: String(projectId) },
      test: async ({ fetch }) => {
        const res = await fetch({
          method: 'POST',
          headers: { Authorization: `Bearer ${token1}` },
          body: JSON.stringify({ title: 'Private Task' }),
        });
        taskId = (await res.json()).task.id;
      },
    });

    await testApiHandler({
      appHandler: taskHandler,
      params: { id: String(taskId) },
      test: async ({ fetch }) => {
        const res = await fetch({
          method: 'PATCH',
          headers: { Authorization: `Bearer ${token2}` },
          body: JSON.stringify({ status: 'done' }),
        });
        expect(res.status).toBe(404);
      },
    });
  });
});