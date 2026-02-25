// src/server/services/projectService.ts
import { projectRepository } from '@/server/repositories/projectRepository';
import type { CreateProjectInput } from '@/lib/validation';

export const projectService = {
  getUserProjects(userId: number) {
    return projectRepository.findByUserId(userId);
  },

  getProject(projectId: number, userId: number) {
    const project = projectRepository.findById(projectId);

    // Return null instead of throwing — let the route handler decide the HTTP response
    if (!project || project.user_id !== userId) {
      return null;
    }

    return project;
  },

  createProject(userId: number, data: CreateProjectInput) {
    return projectRepository.create(userId, data);
  },

  updateProject(projectId: number, userId: number, data: Partial<CreateProjectInput>) {
    if (!projectRepository.belongsToUser(projectId, userId)) {
      return null;
    }

    return projectRepository.update(projectId, data);
  },

  deleteProject(projectId: number, userId: number): boolean {
    if (!projectRepository.belongsToUser(projectId, userId)) {
      return false;
    }

    projectRepository.delete(projectId);
    return true;
  },
};