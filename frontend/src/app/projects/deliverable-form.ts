import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Deliverable, ProjectsApi } from '../core/projects';

@Component({
  selector: 'app-deliverable-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './deliverable-form.html',
  styleUrl: './forms.css',
})
export class DeliverableForm implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ProjectsApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly projectId = this.route.snapshot.paramMap.get('id') ?? '';
  protected readonly id = this.route.snapshot.paramMap.get('deliverableId') ?? undefined;
  protected readonly loading = signal(!!this.id);
  protected readonly error = signal('');
  protected readonly ready = signal(!this.id);
  protected readonly submitted = signal(false);
  protected readonly saving = signal(false);
  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(150)]],
    description: ['', Validators.maxLength(5000)],
    due_date: ['', Validators.required],
    simulated_file: ['', Validators.maxLength(255)],
    status: ['pending' as Deliverable['status'], Validators.required],
  });

  ngOnInit() {
    if (!this.id) return;
    this.api.deliverable(this.id).subscribe({
      next: (entry) => {
        if (entry.project !== Number(this.projectId)) {
          this.error.set('El entregable no pertenece a este proyecto.');
        } else {
          this.form.patchValue(entry);
          this.ready.set(true);
        }
        this.loading.set(false);
      },
      error: () => { this.loading.set(false); this.error.set('No se pudo cargar el entregable.'); },
    });
  }

  protected save() {
    this.submitted.set(true);
    if (this.form.invalid || this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    this.api.saveDeliverable({ ...this.form.getRawValue(), project: Number(this.projectId) }, this.id).subscribe({
      next: () => { void this.router.navigate(['/projects', this.projectId]); },
      error: () => { this.saving.set(false); this.error.set('No se pudo guardar el entregable.'); },
    });
  }
}
