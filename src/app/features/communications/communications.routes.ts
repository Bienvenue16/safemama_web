import { Routes } from '@angular/router';

/**
 * Routes Communications & Rappels SMS/Vocaux (05-07 - Module 4).
 * Partagé entre ADMIN (/admin/communications) et AGENT_SANTE (/agent/communications).
 */
export const COMMUNICATIONS_ROUTES: Routes = [
  {
    path: '',
    title: 'Communications & Rappels - SafeMama.AI',
    loadComponent: () =>
      import('./pages/communications-dashboard/communications-dashboard.component').then(
        (m) => m.CommunicationsDashboardComponent
      ),
  },
];
