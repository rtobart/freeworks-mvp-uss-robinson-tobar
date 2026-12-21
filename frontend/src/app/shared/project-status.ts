import { Component, input } from '@angular/core';
import { Project, statusLabels } from '../core/projects';

@Component({
  selector: 'app-project-status',
  template: '<span [class.delayed]="status() === \'delayed\'">{{ labels[status()] }}</span>',
  styles: [`
    span { color: #686761; font-size: inherit; }
    .delayed { color: #a13c37; }
  `],
})
export class ProjectStatus {
  readonly status = input.required<Project['status']>();
  protected readonly labels = statusLabels;
}
