// src/server/services/taskService.ts
import { taskRepository } from '@/server/repositories/taskRepository';
import { projectRepository } from '@/server/repositories/projectRepository';
import type { CreateTaskInput } from '@/lib/validation';

export const taskService = {
  getProjectTasks(projectId: number, userId: number) {
    // Verify user owns the project before returning its tasks
    if (!projectRepository.belongsToUser(projectId, userId)) {
      return null;
    }

    return taskRepository.findByProjectId(projectId);
  },

  getUserTasks(userId: number) {
    return taskRepository.findByUserId(userId);
  },

  getTask(taskId: number, userId: number) {
    const task = taskRepository.findById(taskId);

    if (!task || task.user_id !== userId) {
      return null;
    }

    return task;
  },

  createTask(projectId: number, userId: number, data: CreateTaskInput) {
    // Double-check project ownership before creating a task inside it
    if (!projectRepository.belongsToUser(projectId, userId)) {
      return null;
    }

    return taskRepository.create(projectId, userId, data);
  },

  updateTask(taskId: number, userId: number, data: Partial<CreateTaskInput>) {
    if (!taskRepository.belongsToUser(taskId, userId)) {
      return null;
    }

    return taskRepository.update(taskId, data);
  },

  deleteTask(taskId: number, userId: number): boolean {
    if (!taskRepository.belongsToUser(taskId, userId)) {
      return false;
    }

    taskRepository.delete(taskId);
    return true;
  },
};