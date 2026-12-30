import { Routes } from '@angular/router';
import { AccueilPatienteComponent } from './accueil/accueil-patiente.component';
import { ChatbotPatienteComponent } from './chatbot/chatbot-patiente.component';
import { HistoriquePatienteComponent } from './historique/historique-patiente.component';
import { ConseilsListeComponent } from './conseils/conseils-liste.component';
import { ConseilDetailComponent } from './conseils/conseil-detail.component';

/**
 * Routes de l'espace Patiente (03-01 à 03-09).
 * Dossier dédié : src/app/features/patiente/ (ZONGO Noufou).
 *
 * Routes lazy-loaded dans web-layout (voir app.routes.ts).
 * Le `screenCode`/`screenTitle` sont conservés comme métadonnées
 * de doc ; ils ne sont plus consommés par un `FeaturePlaceholderComponent`.
 */
export const PATIENTE_ROUTES: Routes = [
  {
    path: '',
    title: 'Mon espace - SafeMama.AI',
    component: AccueilPatienteComponent,
    data: {
      screenCode: '03-01',
      screenTitle: 'Accueil Patiente',
      screenSubtitle: 'Votre prochain rendez-vous CPN, conseils du jour et accès rapide au chatbot.',
      apiPath: '/api/v1/chatbot/messages',
      folderPath: 'src/app/features/patiente',
    },
  },
  {
    path: 'chatbot',
    title: 'Assistant SafeMama - SafeMama.AI',
    component: ChatbotPatienteComponent,
    data: {
      screenCode: '03-02 à 03-06',
      screenTitle: 'Assistant éducatif SafeMama',
      screenSubtitle: 'Réponses sourcées OMS/UNICEF et coupe-circuit d’urgence CRITIQUE/MODEREE.',
      apiPath: '/api/v1/chatbot/messages',
      folderPath: 'src/app/features/patiente',
    },
  },
  {
    path: 'historique',
    title: 'Historique - SafeMama.AI',
    component: HistoriquePatienteComponent,
    data: {
      screenCode: '03-07',
      screenTitle: 'Historique des conversations',
      screenSubtitle: 'Derniers échanges avec l’assistant SafeMama.',
      apiPath: '/api/v1/chatbot/historique',
      folderPath: 'src/app/features/patiente',
    },
  },
  {
    path: 'conseils',
    title: 'Conseils validés - SafeMama.AI',
    component: ConseilsListeComponent,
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
    component: ConseilDetailComponent,
    data: {
      screenCode: '03-09',
      screenTitle: 'Détail du conseil éducatif',
      screenSubtitle: 'Contenu validé avec source officielle.',
      apiPath: '/api/v1/conseils-educatifs',
      folderPath: 'src/app/features/patiente',
    },
  },
];
