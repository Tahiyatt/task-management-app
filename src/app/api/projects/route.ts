import { NextResponse } from 'next/server';
import { withAuth, AuthenticatedRequest } from '@/server/middleware/authenticate';
import { projectService } from '@/server/services/projectService';
import { CreateProjectSchema } from '@/lib/validation';

import { ZodError } from 'zod';

// GET /api/projects — list all projects for the authenticated user
export const GET = withAuth(async (req: AuthenticatedRequest) => {
  try {
    const projects = projectService.getUserProjects(req.user.sub);
    return NextResponse.json({ projects });
  } catch (err) {
    console.error('[GET /api/projects]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
});

// POST /api/projects — create a new project
export const POST = withAuth(async (req: AuthenticatedRequest) => {
  try {
    const body = await req.json();
    const input = CreateProjectSchema.parse(body);
    const project = projectService.createProject(req.user.sub, input);
    return NextResponse.json({ project }, { status: 201 });
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: err.flatten().fieldErrors },
        { status: 400 }
      );
    }
    console.error('[POST /api/projects]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
});