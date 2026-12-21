import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

export interface Project {
  id: number;
  client: number;
  client_name: string;
  name: string;
  description: string;
  start_date: string;
  due_date: string;
  priority: 'low' | 'medium' | 'high';
  status: 'pending' | 'in_progress' | 'completed' | 'delayed';
  effective_status: Project['status'];
  progress: number;
}

export interface Deliverable {
  id: number;
  name: string;
  description: string;
  due_date: string;
  simulated_file: string;
  status: 'pending' | 'delivered';
}

export interface Comment {
  id: number;
  content: string;
  created_at: string;
}

export const statusLabels: Record<Project['status'], string> = {
  pending: 'Pendiente', in_progress: 'En progreso', completed: 'Finalizado', delayed: 'Atrasado',
};

export const priorityLabels: Record<Project['priority'], string> = {
  low: 'Baja', medium: 'Media', high: 'Alta',
};

@Injectable({ providedIn: 'root' })
export class ProjectsApi {
  private readonly http = inject(HttpClient);

  list() { return this.http.get<Project[]>('/api/projects/'); }
  detail(id: string) { return this.http.get<Project>(`/api/projects/${encodeURIComponent(id)}/`); }
  deliverables(id: string) { return this.http.get<Deliverable[]>('/api/deliverables/', { params: { project: id } }); }
  comments(id: string) { return this.http.get<Comment[]>('/api/comments/', { params: { project: id } }); }
}
