import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Project, priorityLabels } from '../core/projects';
import { ProjectStatus } from './project-status';

@Component({
  selector: 'app-project-row',
  imports: [RouterLink, ProjectStatus],
  template: `
    <a class="project-row" [routerLink]="['/projects', project().id]">
      <div class="project-main">
        <strong>{{ project().name }}</strong>
        <span>{{ project().client_name }} · {{ project().description }}</span>
      </div>
      <div class="project-meta">
        <app-project-status [status]="project().effective_status" />
        <span>Prioridad {{ priorities[project().priority] }}</span>
        <span>Vence {{ project().due_date }}</span>
        <span>{{ project().progress }}% entregado</span>
        @if (project().is_due_soon) { <span class="soon">Vence pronto</span> }
      </div>
    </a>
  `,
  styleUrl: '../projects/projects.css',
})
export class ProjectRow {
  readonly project = input.required<Project>();
  protected readonly priorities = priorityLabels;
}
