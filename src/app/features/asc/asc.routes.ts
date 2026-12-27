import { Routes } from '@angular/router';
import { FeaturePlaceholderComponent } from '../../shared/components/feature-placeholder/feature-placeholder.component';

/**
 * Routes de l'espace ASC (04-01 à 04-03 — lecture seule sur les conseils).
 * Dossier dédié : src/app/features/asc/ (ZONGO Abdrafith).
 */
export const ASC_ROUTES: Routes = [
  {
    path: '',
    title: 'Accueil ASC — SafeMama.AI',
    component: FeaturePlaceholderComponent,
    data: {
      screenCode: '04-01',
      screenTitle: 'Accueil Agent de Santé Communautaire',
      screenSubtitle: 'Synthèse des patientes à relancer dans votre zone d’intervention.',
      apiPath: '/api/v1/module3/asc',
      folderPath: 'src/app/features/asc',
    },
  },
  {
    path: 'relances',
    title: 'Relances terrain ASC — SafeMama.AI',
    component: FeaturePlaceholderComponent,
    data: {
      screenCode: '04-01',
      screenTitle: 'Relances communautaires',
      screenSubtitle: 'Liste priorisée des retards et confirmation de relance terrain.',
      apiPath: '/api/v1/module3/asc',
      folderPath: 'src/app/features/asc',
    },
  },
  {
    path: 'conseils',
    title: 'Conseils validés (Lecture seule) — SafeMama.AI',
    component: FeaturePlaceholderComponent,
    data: {
      screenCode: '04-02',
      screenTitle: 'Bibliothèque des conseils validés',
      screenSubtitle: 'Lecture seule — validé par les médecins et sages-femmes.',
      apiPath: '/api/v1/conseils-educatifs',
      folderPath: 'src/app/features/asc',
    },
  },
  {
    path: 'conseils/:id',
    title: 'Détail conseil (Lecture seule) — SafeMama.AI',
    component: FeaturePlaceholderComponent,
    data: {
      screenCode: '04-03',
      screenTitle: 'Fiche conseil éducatif',
      screenSubtitle: 'Lecture seule — aucune action d’édition disponible pour le rôle ASC.',
      apiPath: '/api/v1/conseils-educatifs',
      folderPath: 'src/app/features/asc',
    },
  },
];
