import { Routes } from '@angular/router';
import { AuthGuard } from './guards/auth.guard';
export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./components/auth/auth.component').then(m => m.AuthComponent) },
  { path: 'profile', canActivate: [AuthGuard], loadComponent: () => import('./components/profile/profile.component').then(m => m.ProfileComponent) },
  { path: 'tracker', canActivate: [AuthGuard], loadComponent: () => import('./components/tracker/tracker.component').then(m => m.TrackerComponent) },
  { path: '**', redirectTo: '/login' }
];
