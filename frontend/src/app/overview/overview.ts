import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Project, ProjectsApi, statusLabels } from '../core/projects';
import { Api } from '../core/api';

@Component({
  selector: 'app-overview',
  imports: [RouterLink],
  templateUrl: './overview.html',
  styleUrl: './overview.css',
})
export class Overview implements OnInit {
  private readonly api = inject(Api);
  private readonly projectsApi = inject(ProjectsApi);
  protected readonly projects = signal<Project[]>([]);
  protected readonly dashboardState = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly total = computed(() => this.projects().length);
  protected readonly average = computed(() => this.total()
    ? Math.round(this.projects().reduce((sum, project) => sum + project.progress, 0) / this.total()) : 0);
  protected readonly dueSoon = computed(() => this.projects().filter((project) => project.is_due_soon));
  protected readonly overdue = computed(() => this.projects().filter((project) => project.effective_status === 'delayed').length);
  protected readonly distribution = computed(() => (Object.keys(statusLabels) as Project['status'][]).map((status) => ({
    status,
    label: statusLabels[status],
    count: this.projects().filter((project) => project.effective_status === status).length,
  })));
  protected readonly connection = signal<'loading' | 'connected' | 'error'>('loading');
  protected readonly message = signal('');

  ngOnInit() {
    this.refreshConnection();
    this.loadDashboard();
  }

  protected loadDashboard() {
    this.dashboardState.set('loading');
    this.projectsApi.list().subscribe({
      next: (projects) => { this.projects.set(projects); this.dashboardState.set('ready'); },
      error: () => this.dashboardState.set('error'),
    });
  }

  protected refreshConnection() {
    this.connection.set('loading');
    this.api.getWelcome().subscribe({
      next: (response) => {
        this.message.set(response.message);
        this.connection.set('connected');
      },
      error: () => {
        this.message.set('');
        this.connection.set('error');
      },
    });
  }
}
