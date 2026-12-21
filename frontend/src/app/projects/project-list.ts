import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Project, ProjectsApi, priorityLabels, statusLabels } from '../core/projects';

@Component({
  selector: 'app-project-list',
  imports: [RouterLink],
  templateUrl: './project-list.html',
  styleUrl: './projects.css',
})
export class ProjectList implements OnInit {
  private readonly api = inject(ProjectsApi);
  protected readonly projects = signal<Project[]>([]);
  protected readonly state = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly statuses = statusLabels;
  protected readonly priorities = priorityLabels;

  ngOnInit() { this.load(); }

  protected load() {
    this.state.set('loading');
    this.api.list().subscribe({
      next: (projects) => { this.projects.set(projects); this.state.set('ready'); },
      error: () => this.state.set('error'),
    });
  }
}
