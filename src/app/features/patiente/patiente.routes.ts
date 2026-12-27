import { Routes } from '@angular/router';
import { FeaturePlaceholderComponent } from '../../shared/components/feature-placeholder/feature-placeholder.component';

/**
 * Routes de l'espace Patiente (03-01 à 03-09).
 * Dossier dédié : src/app/features/patiente/ (ZONGO Noufou).
 */
export const PATIENTE_ROUTES: Routes = [
  {
    path: '',
    title: 'Mon espace - SafeMama.AI',
    component: FeaturePlaceholderComponent,
    data: {
      screenCode: '03-01',
      screenTitle: 'Accueil Patiente',
      screenSubtitle: 'Votre prochain rendez-vous CPN, conseils du jour et accès rapide au chatbot.',
      apiPath: '/api/v1/auth/me',
      folderPath: 'src/app/features/patiente',
    },
  },
  {
    path: 'suivi',
    title: 'Mon suivi grossesse - SafeMama.AI',
    component: FeaturePlaceholderComponent,
    data: {
      screenCode: '03-01',
      screenTitle: 'Mon calendrier CPN et vaccinations',
      screenSubtitle: 'Suivi de vos consultations prénatales et rappels.',
      apiPath: '/api/v1/module3/rendez-vous',
      folderPath: 'src/app/features/patiente',
    },
  },
  {
    path: 'chatbot',
    title: 'Assistant SafeMama - SafeMama.AI',
    component: FeaturePlaceholderComponent,
    data: {
      screenCode: '03-02 à 03-06',
      screenTitle: 'Assistant éducatif SafeMama',
      screenSubtitle: 'Réponses sourcées OMS/UNICEF et coupe-circuit d’urgence CRITIQUE/MODEREE.',
      apiPath: '/api/v1/chatbot',
      folderPath: 'src/app/features/patiente',
    },
  },
  {
    path: 'conseils',
    title: 'Conseils validés - SafeMama.AI',
    component: FeaturePlaceholderComponent,
    data: {
      screenCode: '03-08',
      screenTitle: 'Bibliothèque des conseils validés',
      screenSubtitle: 'Allaitement, grossesse, nutrition et vaccination PEV.',
      apiPath: '/api/v1/conseils-educatifs',
      folderPath: 'src/app/features/patiente',
    },
  },
  {
    path: 'conseils/:id',
    title: 'Détail conseil - SafeMama.AI',
    component: FeaturePlaceholderComponent,
    data: {
      screenCode: '03-09',
      screenTitle: 'Détail du conseil éducatif',
      screenSubtitle: 'Contenu validé avec source officielle.',
      apiPath: '/api/v1/conseils-educatifs',
      folderPath: 'src/app/features/patiente',
    },
  },
  {
    path: 'csps',
    title: 'Mon CSPS - SafeMama.AI',
    component: FeaturePlaceholderComponent,
    data: {
      screenCode: '03-07',
      screenTitle: 'Centres de santé CSPS proches',
      screenSubtitle: 'Coordonnées de votre CSPS de rattachement et numéro d’urgence 112.',
      apiPath: '/api/v1/chatbot',
      folderPath: 'src/app/features/patiente',
    },
  },
];
