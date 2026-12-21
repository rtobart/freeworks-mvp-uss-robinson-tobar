import { Routes } from '@angular/router';
import { Overview } from './overview/overview';
import { ProjectList } from './projects/project-list';
import { ProjectForm } from './projects/project-form';
import { DeliverableForm } from './projects/deliverable-form';
import { ProjectDetail } from './projects/project-detail';

export const routes: Routes = [
  { path: '', component: Overview },
  { path: 'projects', component: ProjectList },
  { path: 'projects/new', component: ProjectForm },
  { path: 'projects/:id/edit', component: ProjectForm },
  { path: 'projects/:id/deliverables/new', component: DeliverableForm },
  { path: 'projects/:id/deliverables/:deliverableId/edit', component: DeliverableForm },
  { path: 'projects/:id', component: ProjectDetail },
  { path: '**', redirectTo: '' },
];
