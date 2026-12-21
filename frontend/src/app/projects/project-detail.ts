import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Comment, Deliverable, Project, ProjectsApi, priorityLabels, statusLabels } from '../core/projects';

@Component({
  selector: 'app-project-detail',
  imports: [RouterLink],
  templateUrl: './project-detail.html',
  styleUrl: './projects.css',
})
export class ProjectDetail implements OnInit {
  private readonly api = inject(ProjectsApi);
  private readonly route = inject(ActivatedRoute);
  protected readonly project = signal<Project | null>(null);
  protected readonly deliverables = signal<Deliverable[]>([]);
  protected readonly comments = signal<Comment[]>([]);
  protected readonly state = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly statuses = statusLabels;
  protected readonly priorities = priorityLabels;

  ngOnInit() {
    this.route.paramMap.subscribe(() => this.load());
  }

  protected load() {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    this.state.set('loading');
    forkJoin({
      project: this.api.detail(id),
      deliverables: this.api.deliverables(id),
      comments: this.api.comments(id),
    }).subscribe({
      next: (data) => {
        this.project.set(data.project);
        this.deliverables.set(data.deliverables);
        this.comments.set(data.comments);
        this.state.set('ready');
      },
      error: () => this.state.set('error'),
    });
  }
}
