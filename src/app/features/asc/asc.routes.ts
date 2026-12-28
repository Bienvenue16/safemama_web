import { Routes } from '@angular/router';

/**
 * Routes de l'espace ASC (04-01 à 04-03 - lecture seule sur les conseils).
 */
export const ASC_ROUTES: Routes = [
  {
    path: '',
    title: 'Accueil ASC - SafeMama.AI',
    loadComponent: () =>
      import('./pages/asc-accueil/asc-accueil.component').then(
        (m) => m.AscAccueilComponent
      ),
  },
  {
    path: 'relances',
    title: 'Relances terrain ASC - SafeMama.AI',
    loadComponent: () =>
      import('./pages/asc-accueil/asc-accueil.component').then(
        (m) => m.AscAccueilComponent
      ),
  },
  {
    path: 'conseils',
    title: 'Conseils validés (Lecture seule) - SafeMama.AI',
    loadComponent: () =>
      import('./pages/asc-conseils/asc-conseils.component').then(
        (m) => m.AscConseilsComponent
      ),
  },
  {
    path: 'conseils/:id',
    title: 'Détail conseil (Lecture seule) - SafeMama.AI',
    loadComponent: () =>
      import('./pages/asc-conseil-detail/asc-conseil-detail.component').then(
        (m) => m.AscConseilDetailComponent
      ),
  },
];
