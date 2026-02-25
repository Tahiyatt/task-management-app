import { NextResponse } from 'next/server';
import { withAuth, AuthenticatedRequest } from '@/server/middleware/authenticate';
import { projectService } from '@/server/services/projectService';
import { UpdateProjectSchema } from '@/lib/validation';
import { ZodError } from 'zod';

// GET /api/projects/:id
export const GET = withAuth(async (req: AuthenticatedRequest, { params }) => {
  try {
    const projectId = parseInt(params.id, 10);

    if (isNaN(projectId)) {
      return NextResponse.json({ error: 'Invalid project ID' }, { status: 400 });
    }

    const project = projectService.getProject(projectId, req.user.sub);

    if (!project) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    return NextResponse.json({ project });
  } catch (err) {
    console.error('[GET /api/projects/:id]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
});

// PATCH /api/projects/:id
export const PATCH = withAuth(async (req: AuthenticatedRequest, { params }) => {
  try {
    const projectId = parseInt(params.id, 10);

    if (isNaN(projectId)) {
      return NextResponse.json({ error: 'Invalid project ID' }, { status: 400 });
    }

    const body = await req.json();
    const input = UpdateProjectSchema.parse(body);

    const project = projectService.updateProject(projectId, req.user.sub, input);

    if (!project) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    return NextResponse.json({ project });
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: err.flatten().fieldErrors },
        { status: 400 }
      );
    }
    console.error('[PATCH /api/projects/:id]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
});

// DELETE /api/projects/:id
export const DELETE = withAuth(async (req: AuthenticatedRequest, { params }) => {
  try {
    const projectId = parseInt(params.id, 10);

    if (isNaN(projectId)) {
      return NextResponse.json({ error: 'Invalid project ID' }, { status: 400 });
    }

    const deleted = projectService.deleteProject(projectId, req.user.sub);

    if (!deleted) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Project deleted successfully' });
  } catch (err) {
    console.error('[DELETE /api/projects/:id]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
});