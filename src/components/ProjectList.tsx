'use client';

import Link from 'next/link';
import styles from './ProjectList.module.css';

export interface Project {
  id: number;
  name: string;
  description: string | null;
  color: string;
  created_at: string;
}

interface ProjectListProps {
  projects: Project[];
  onDelete: (id: number) => Promise<void>;
}

export function ProjectList({ projects, onDelete }: ProjectListProps) {
  if (projects.length === 0) {
    return (
      <div className={styles.empty}>
        <p>No projects yet.</p>
        <p className={styles.emptyHint}>Create one to get started.</p>
      </div>
    );
  }

  return (
    <ul className={styles.list}>
      {projects.map((project) => (
        <li key={project.id} className={styles.item}>
          <div
            className={styles.colorBar}
            style={{ backgroundColor: project.color }}
          />
          <div className={styles.content}>
            <Link href={`/dashboard/projects/${project.id}`} className={styles.name}>
              {project.name}
            </Link>
            {project.description && (
              <p className={styles.description}>{project.description}</p>
            )}
          </div>
          <button
            className={styles.deleteBtn}
            onClick={() => {
              if (confirm(`Delete project "${project.name}"? All tasks will be deleted.`)) {
                onDelete(project.id);
              }
            }}
            aria-label={`Delete ${project.name}`}
          >
            ✕
          </button>
        </li>
      ))}
    </ul>
  );
}