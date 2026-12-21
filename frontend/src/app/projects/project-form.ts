import { Component, inject, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { Client, Project, ProjectsApi, priorityLabels, statusLabels } from '../core/projects';

@Component({
  selector: 'app-project-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './project-form.html',
  styleUrl: './forms.css',
})
export class ProjectForm implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ProjectsApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly id = this.route.snapshot.paramMap.get('id') ?? undefined;
  protected readonly clients = signal<Client[]>([]);
  protected readonly loading = signal(true);
  protected readonly loaded = signal(false);
  protected readonly error = signal('');
  protected readonly saving = signal(false);
  protected readonly submitted = signal(false);
  protected readonly showClient = signal(false);
  protected readonly allowedStatuses = signal<Project['status'][]>(['pending', 'in_progress']);
  protected readonly statusLabels = statusLabels;
  protected readonly priorities = Object.entries(priorityLabels) as [Project['priority'], string][];
  protected readonly form = this.fb.nonNullable.group({
    client: [0, Validators.min(1)],
    name: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(150)]],
    description: ['', Validators.maxLength(5000)],
    start_date: ['', Validators.required],
    due_date: ['', Validators.required],
    priority: ['medium' as Project['priority'], Validators.required],
    status: ['pending' as Project['status'], Validators.required],
  });
  protected readonly clientForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email]],
  });
  protected readonly clientSubmitted = signal(false);

  ngOnInit() { this.load(); }

  protected load() {
    this.loading.set(true);
    this.error.set('');
    forkJoin({ clients: this.api.clients(), project: this.id ? this.api.detail(this.id) : of(null) }).subscribe({
      next: ({ clients, project }) => {
        this.clients.set(clients);
        if (project) {
          this.form.patchValue(project);
          this.allowedStatuses.set(project.allowed_statuses);
        }
        this.loaded.set(true);
        this.loading.set(false);
      },
      error: () => { this.loading.set(false); this.error.set('No se pudieron cargar los datos.'); },
    });
  }

  protected dateInvalid() {
    const { start_date, due_date } = this.form.getRawValue();
    return !!start_date && !!due_date && due_date < start_date;
  }

  protected save() {
    this.submitted.set(true);
    if (this.form.invalid || this.dateInvalid() || this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    this.api.saveProject(this.form.getRawValue(), this.id).subscribe({
      next: (project) => { void this.router.navigate(['/projects', project.id]); },
      error: (response: HttpErrorResponse) => {
        this.saving.set(false);
        this.error.set(response.error?.status?.[0] ?? 'No se pudo guardar. Revisa los datos e inténtalo nuevamente.');
      },
    });
  }

  protected addClient() {
    this.clientSubmitted.set(true);
    if (this.clientForm.invalid || this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    this.api.createClient(this.clientForm.getRawValue()).subscribe({
      next: (client) => {
        this.clients.update((clients) => [...clients, client]);
        this.form.controls.client.setValue(client.id);
        this.clientForm.reset();
        this.clientSubmitted.set(false);
        this.showClient.set(false);
        this.saving.set(false);
      },
      error: () => { this.saving.set(false); this.error.set('No se pudo guardar el cliente. Revisa el correo.'); },
    });
  }

  protected cancelLink() { return this.id ? ['/projects', this.id] : ['/projects']; }
}
