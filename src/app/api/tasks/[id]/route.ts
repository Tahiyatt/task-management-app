import { NextResponse } from 'next/server';
import { withAuth, AuthenticatedRequest } from '@/server/middleware/authenticate';
import { taskService } from '@/server/services/taskServices';
import { UpdateTaskSchema } from '@/lib/validation';
import { ZodError } from 'zod';

// GET /api/tasks/:id
export const GET = withAuth(async (req: AuthenticatedRequest, { params }) => {
  try {
    const taskId = parseInt(params.id, 10);

    if (isNaN(taskId)) {
      return NextResponse.json({ error: 'Invalid task ID' }, { status: 400 });
    }

    const task = taskService.getTask(taskId, req.user.sub);

    if (!task) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    return NextResponse.json({ task });
  } catch (err) {
    console.error('[GET /api/tasks/:id]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
});

// PATCH /api/tasks/:id
export const PATCH = withAuth(async (req: AuthenticatedRequest, { params }) => {
  try {
    const taskId = parseInt(params.id, 10);

    if (isNaN(taskId)) {
      return NextResponse.json({ error: 'Invalid task ID' }, { status: 400 });
    }

    const body = await req.json();
    const input = UpdateTaskSchema.parse(body);

    const task = taskService.updateTask(taskId, req.user.sub, input);

    if (!task) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    return NextResponse.json({ task });
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: err.flatten().fieldErrors },
        { status: 400 }
      );
    }
    console.error('[PATCH /api/tasks/:id]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
});

// DELETE /api/tasks/:id
export const DELETE = withAuth(async (req: AuthenticatedRequest, { params }) => {
  try {
    const taskId = parseInt(params.id, 10);

    if (isNaN(taskId)) {
      return NextResponse.json({ error: 'Invalid task ID' }, { status: 400 });
    }

    const deleted = taskService.deleteTask(taskId, req.user.sub);

    if (!deleted) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Task deleted successfully' });
  } catch (err) {
    console.error('[DELETE /api/tasks/:id]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
});