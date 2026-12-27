import { Routes } from '@angular/router';
import { FeaturePlaceholderComponent } from '../../shared/components/feature-placeholder/feature-placeholder.component';

/**
 * Routes de l'espace Administration (06-01 à 06-06 + 05-07 Communications).
 * Dossier dédié : src/app/features/admin/ (ZONGO Abdrafith).
 */
export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    title: 'Statistiques générales — SafeMama.AI',
    component: FeaturePlaceholderComponent,
    data: {
      screenCode: '06-01',
      screenTitle: 'Statistiques générales',
      screenSubtitle: 'Indicateurs anonymisés de la plateforme par CSPS et période.',
      apiPath: '/api/v1/admin/statistiques',
      folderPath: 'src/app/features/admin',
    },
  },
  {
    path: 'comptes',
    title: 'Gestion des comptes — SafeMama.AI',
    component: FeaturePlaceholderComponent,
    data: {
      screenCode: '06-02',
      screenTitle: 'Gestion des comptes utilisateurs',
      screenSubtitle: 'Création, modification, désactivation et réactivation des comptes.',
      apiPath: '/api/v1/admin/comptes',
      folderPath: 'src/app/features/admin',
    },
  },
  {
    path: 'csps',
    title: 'Gestion des CSPS — SafeMama.AI',
    component: FeaturePlaceholderComponent,
    data: {
      screenCode: '06-03',
      screenTitle: 'Centres de santé (CSPS)',
      screenSubtitle: 'Référentiel des CSPS actifs et désactivés sans perte d’historique.',
      apiPath: '/api/v1/admin/csps',
      folderPath: 'src/app/features/admin',
    },
  },
  {
    path: 'regles-calendrier',
    title: 'Règles du calendrier CPN — SafeMama.AI',
    component: FeaturePlaceholderComponent,
    data: {
      screenCode: '06-04',
      screenTitle: 'Paramétrage versionné du calendrier CPN',
      screenSubtitle: 'Protocole actif et historique des versions des règles de suivi.',
      apiPath: '/api/v1/admin/regles-calendrier',
      folderPath: 'src/app/features/admin',
    },
  },
  {
    path: 'journaux-acces',
    title: 'Journal des accès — SafeMama.AI',
    component: FeaturePlaceholderComponent,
    data: {
      screenCode: '06-05',
      screenTitle: 'Journal des accès et audit',
      screenSubtitle: 'Traçabilité paginée des connexions et actions d’administration.',
      apiPath: '/api/v1/admin/journaux-acces',
      folderPath: 'src/app/features/admin',
    },
  },
  {
    path: 'moderation',
    title: 'Modération des conseils — SafeMama.AI',
    component: FeaturePlaceholderComponent,
    data: {
      screenCode: '06-06',
      screenTitle: 'Modération des conseils éducatifs',
      screenSubtitle: 'Publication, dépublication et suppression des contenus RAG.',
      apiPath: '/api/v1/conseils-educatifs',
      folderPath: 'src/app/features/admin',
    },
  },
  {
    path: 'communications',
    loadChildren: () =>
      import('../communications/communications.routes').then(
        (m) => m.COMMUNICATIONS_ROUTES
      ),
  },
];
