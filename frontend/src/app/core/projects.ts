import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

export interface Client {
  id: number;
  name: string;
  email: string;
}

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
  is_due_soon: boolean;
  allowed_statuses: Project['status'][];
}

export interface Deliverable {
  id: number;
  name: string;
  description: string;
  due_date: string;
  simulated_file: string;
  status: 'pending' | 'delivered';
}

export type ProjectInput = Omit<Project, 'id' | 'client_name' | 'effective_status' | 'progress' | 'is_due_soon' | 'allowed_statuses'>;
export type DeliverableInput = Omit<Deliverable, 'id'> & { project: number };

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

  clients() { return this.http.get<Client[]>('/api/clients/'); }
  createClient(data: Omit<Client, 'id'>) { return this.http.post<Client>('/api/clients/', data); }
  saveProject(data: ProjectInput, id?: string) {
    return id ? this.http.patch<Project>(`/api/projects/${encodeURIComponent(id)}/`, data)
      : this.http.post<Project>('/api/projects/', data);
  }
  deliverable(id: string) { return this.http.get<Deliverable & { project: number }>(`/api/deliverables/${encodeURIComponent(id)}/`); }
  saveDeliverable(data: DeliverableInput, id?: string) {
    return id ? this.http.patch<Deliverable>(`/api/deliverables/${encodeURIComponent(id)}/`, data)
      : this.http.post<Deliverable>('/api/deliverables/', data);
  }
  list(filters: Record<string, string> = {}) { return this.http.get<Project[]>('/api/projects/', { params: filters }); }
  detail(id: string) { return this.http.get<Project>(`/api/projects/${encodeURIComponent(id)}/`); }
  deliverables(id: string) { return this.http.get<Deliverable[]>('/api/deliverables/', { params: { project: id } }); }
  addComment(project: number, content: string) {
    return this.http.post<Comment>('/api/comments/', { project, content });
  }
  comments(id: string) { return this.http.get<Comment[]>('/api/comments/', { params: { project: id } }); }
}
