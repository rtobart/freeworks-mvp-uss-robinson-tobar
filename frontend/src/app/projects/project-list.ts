import { KeyValuePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ProjectRow } from '../shared/project-row';
import { Client, Project, ProjectsApi, priorityLabels, statusLabels } from '../core/projects';

@Component({
  selector: 'app-project-list',
  imports: [RouterLink, ReactiveFormsModule, KeyValuePipe, ProjectRow],
  templateUrl: './project-list.html',
  styleUrl: './projects.css',
})
export class ProjectList implements OnInit {
  private readonly api = inject(ProjectsApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  protected readonly projects = signal<Project[]>([]);
  protected readonly clients = signal<Client[]>([]);
  protected readonly state = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly statuses = statusLabels;
  protected readonly priorities = priorityLabels;
  protected readonly form = this.fb.nonNullable.group({
    q: '', client: '', status: '', priority: '', due_from: '', due_to: '', attention: '',
  });

  ngOnInit() {
    this.api.clients().subscribe({ next: (clients) => this.clients.set(clients), error: () => this.clients.set([]) });
    this.route.queryParamMap.subscribe((params) => {
      const filters = {
        q: params.get('q') ?? '', client: params.get('client') ?? '',
        status: params.get('status') ?? '', priority: params.get('priority') ?? '',
        due_from: params.get('due_from') ?? '', due_to: params.get('due_to') ?? '',
        attention: params.get('attention') ?? '',
      };
      this.form.setValue(filters);
      this.load();
    });
  }

  protected apply() {
    const filters = Object.fromEntries(Object.entries(this.form.getRawValue()).filter(([, value]) => value));
    void this.router.navigate([], { relativeTo: this.route, queryParams: filters });
  }

  protected clear() {
    this.form.reset({ q: '', client: '', status: '', priority: '', due_from: '', due_to: '', attention: '' });
    this.apply();
  }

  protected load() {
    this.state.set('loading');
    const filters = Object.fromEntries(Object.entries(this.form.getRawValue()).filter(([, value]) => value));
    this.api.list(filters).subscribe({
      next: (projects) => { this.projects.set(projects); this.state.set('ready'); },
      error: () => this.state.set('error'),
    });
  }
}
