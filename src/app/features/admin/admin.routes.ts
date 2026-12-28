import { Routes } from '@angular/router';

/**
 * Routes de l'espace Administration (06-01 à 06-06 + 05-07 Communications).
 */
export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    title: 'Statistiques générales - SafeMama.AI',
    loadComponent: () =>
      import('./pages/admin-statistiques/admin-statistiques.component').then(
        (m) => m.AdminStatistiquesComponent
      ),
  },
  {
    path: 'comptes',
    title: 'Gestion des comptes - SafeMama.AI',
    loadComponent: () =>
      import('./pages/admin-comptes/admin-comptes.component').then(
        (m) => m.AdminComptesComponent
      ),
  },
  {
    path: 'csps',
    title: 'Gestion des CSPS - SafeMama.AI',
    loadComponent: () =>
      import('./pages/admin-csps/admin-csps.component').then(
        (m) => m.AdminCspsComponent
      ),
  },
  {
    path: 'regles-calendrier',
    title: 'Règles du calendrier CPN - SafeMama.AI',
    loadComponent: () =>
      import('./pages/admin-regles-calendrier/admin-regles-calendrier.component').then(
        (m) => m.AdminReglesCalendrierComponent
      ),
  },
  {
    path: 'journaux-acces',
    title: 'Journal des accès - SafeMama.AI',
    loadComponent: () =>
      import('./pages/admin-journaux/admin-journaux.component').then(
        (m) => m.AdminJournauxComponent
      ),
  },
  {
    path: 'moderation',
    title: 'Modération des conseils - SafeMama.AI',
    loadComponent: () =>
      import('./pages/admin-moderation/admin-moderation.component').then(
        (m) => m.AdminModerationComponent
      ),
  },
  {
    path: 'communications',
    loadChildren: () =>
      import('../communications/communications.routes').then(
        (m) => m.COMMUNICATIONS_ROUTES
      ),
  },
];
