import { Routes } from '@angular/router';
import { ChecklistPageComponent } from './pages/checklist-page/checklist-page';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'checklist' },
  { path: 'checklist', component: ChecklistPageComponent },
  { path: '**', redirectTo: 'checklist' }
];
