import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ProjectStatus } from '../shared/project-status';
import { Comment, Deliverable, Project, ProjectsApi, priorityLabels, statusLabels } from '../core/projects';

@Component({
  selector: 'app-project-detail',
  imports: [RouterLink, ReactiveFormsModule, ProjectStatus],
  templateUrl: './project-detail.html',
  styleUrl: './projects.css',
})
export class ProjectDetail implements OnInit {
  private readonly api = inject(ProjectsApi);
  private readonly fb = inject(FormBuilder);
  protected readonly commentForm = this.fb.nonNullable.group({
    content: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(2000)]],
  });
  protected readonly commentSubmitted = signal(false);
  protected readonly commentSaving = signal(false);
  protected readonly commentError = signal('');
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

  protected addComment() {
    this.commentSubmitted.set(true);
    const content = this.commentForm.controls.content.value.trim();
    const project = this.project();
    if (!project || content.length < 3 || this.commentForm.invalid || this.commentSaving()) return;
    this.commentSaving.set(true);
    this.commentError.set('');
    this.api.addComment(project.id, content).subscribe({
      next: (comment) => {
        this.comments.update((comments) => [comment, ...comments]);
        this.commentForm.reset();
        this.commentSubmitted.set(false);
        this.commentSaving.set(false);
      },
      error: () => {
        this.commentSaving.set(false);
        this.commentError.set('No se pudo guardar el comentario. Inténtalo nuevamente.');
      },
    });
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
