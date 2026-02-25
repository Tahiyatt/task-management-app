import { describe, it, expect, beforeEach } from 'vitest';
import { testApiHandler } from 'next-test-api-route-handler';
import * as registerHandler from '@/app/api/auth/register/route';
import * as projectsHandler from '@/app/api/projects/route';
import * as projectHandler from '@/app/api/projects/[id]/tasks/route';

// Helper: register a user and get their access token
async function getAuthToken(email = 'proj@example.com', username = 'projuser') {
  let token = '';
  await testApiHandler({
    appHandler: registerHandler,
    test: async ({ fetch }) => {
      const res = await fetch({
        method: 'POST',
        body: JSON.stringify({ email, username, password: 'Password1' }),
      });
      const data = await res.json();
      token = data.accessToken;
    },
  });
  return token;
}

describe('GET /api/projects', () => {
  it('returns empty array for new user', async () => {
    const token = await getAuthToken('getproj@example.com', 'getprojuser');
    await testApiHandler({
      appHandler: projectsHandler,
      test: async ({ fetch }) => {
        const res = await fetch({
          headers: { Authorization: `Bearer ${token}` },
        });
        expect(res.status).toBe(200);
        const data = await res.json();
        expect(data.projects).toEqual([]);
      },
    });
  });

  it('returns 401 without token', async () => {
    await testApiHandler({
      appHandler: projectsHandler,
      test: async ({ fetch }) => {
        const res = await fetch({});
        expect(res.status).toBe(401);
      },
    });
  });
});

describe('POST /api/projects', () => {
  it('creates a project and returns it', async () => {
    const token = await getAuthToken('createproj@example.com', 'createprojuser');
    await testApiHandler({
      appHandler: projectsHandler,
      test: async ({ fetch }) => {
        const res = await fetch({
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({ name: 'My Project', description: 'Test project' }),
        });
        expect(res.status).toBe(201);
        const data = await res.json();
        expect(data.project).toMatchObject({ name: 'My Project', description: 'Test project' });
        expect(data.project).toHaveProperty('id');
      },
    });
  });

  it('returns 400 when name is missing', async () => {
    const token = await getAuthToken('badproj@example.com', 'badprojuser');
    await testApiHandler({
      appHandler: projectsHandler,
      test: async ({ fetch }) => {
        const res = await fetch({
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({ description: 'No name here' }),
        });
        expect(res.status).toBe(400);
      },
    });
  });
});

describe('DELETE /api/projects/:id', () => {
  it('returns 404 when deleting another users project', async () => {
    const token1 = await getAuthToken('owner@example.com', 'owneruser');
    const token2 = await getAuthToken('attacker@example.com', 'attackeruser');

    // User 1 creates a project
    let projectId = 0;
    await testApiHandler({
      appHandler: projectsHandler,
      test: async ({ fetch }) => {
        const res = await fetch({
          method: 'POST',
          headers: { Authorization: `Bearer ${token1}` },
          body: JSON.stringify({ name: 'Owned Project' }),
        });
        const data = await res.json();
        projectId = data.project.id;
      },
    });

    // User 2 tries to delete it — should get 404 not 403
    await testApiHandler({
      appHandler: projectHandler,
      params: { id: String(projectId) },
      test: async ({ fetch }) => {
        const res = await fetch({
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token2}` },
        });
        expect(res.status).toBe(404);
      },
    });
  });
});