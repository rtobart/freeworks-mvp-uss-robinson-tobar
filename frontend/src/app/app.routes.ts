import { Routes } from '@angular/router';
import { Overview } from './overview/overview';
import { ProjectList } from './projects/project-list';
import { ProjectDetail } from './projects/project-detail';

export const routes: Routes = [
  { path: '', component: Overview },
  { path: 'projects', component: ProjectList },
  { path: 'projects/:id', component: ProjectDetail },
  { path: '**', redirectTo: '' },
];
