import { Routes } from '@angular/router';
import { AgentDashboardComponent } from './tableau-de-bord/agent-dashboard.component';
import { AgentPatientesListComponent } from './patientes/agent-patientes-list.component';
import { AgentPatienteDetailComponent } from './patientes/agent-patiente-detail.component';
import { AssistantEditorialComponent } from './assistant-editorial/assistant-editorial.component';
import { AgentConseilsGestionComponent } from './conseils/agent-conseils-gestion.component';
import { AgentRendezVousComponent } from './rendez-vous/agent-rendez-vous.component';

/**
 * Routes de l'espace Agent de santé (05-01 à 05-06 + 05-07 Communications).
 * Dossier dédié : src/app/features/agent/ (ZONGO Noufou).
 *
 * 05-07 Communications : placeholder (non maquétable — remplacer par
 *  la maquette réelle quand elle sera validée).
 */
export const AGENT_ROUTES: Routes = [
  {
    path: '',
    title: 'Tableau de bord Agent de santé - SafeMama.AI',
    component: AgentDashboardComponent,
    data: {
      screenCode: '05-01',
      screenTitle: 'Tableau de bord Agent de santé',
      screenSubtitle: 'Vue synthétique des patientes suivies, rendez-vous et alertes du CSPS.',
      apiPath: '/api/v1/patientes & /api/v1/suivi',
      folderPath: 'src/app/features/agent',
    },
  },
  {
    path: 'patientes',
    title: 'Dossiers patientes - SafeMama.AI',
    component: AgentPatientesListComponent,
    data: {
      screenCode: '05-02',
      screenTitle: 'Dossiers patientes',
      screenSubtitle: 'Inscription, recherche et suivi des grossesses du CSPS.',
      apiPath: '/api/v1/patientes & /api/v1/suivi',
      folderPath: 'src/app/features/agent',
    },
  },
  {
    path: 'patientes/:id',
    title: 'Fiche patiente - SafeMama.AI',
    component: AgentPatienteDetailComponent,
    data: {
      screenCode: '05-03',
      screenTitle: 'Fiche détaillée patiente',
      screenSubtitle: 'Calendrier CPN, consultations, accouchement, enfants et vaccins.',
      apiPath: '/api/v1/patientes/:id/dossier-suivi',
      folderPath: 'src/app/features/agent',
    },
  },
  {
    path: 'assistant-editorial',
    title: 'Assistant éditorial - SafeMama.AI',
    component: AssistantEditorialComponent,
    data: {
      screenCode: '05-04',
      screenTitle: 'Assistant éditorial IA',
      screenSubtitle: 'Génération de brouillons éducatifs et publication dans le RAG.',
      apiPath: '/api/v1/chatbot/medecin/rediger-conseil',
      folderPath: 'src/app/features/agent',
    },
  },
  {
    path: 'conseils',
    title: 'Gestion des conseils - SafeMama.AI',
    component: AgentConseilsGestionComponent,
    data: {
      screenCode: '05-05',
      screenTitle: 'Gestion des conseils éducatifs',
      screenSubtitle: 'Relecture, édition et publication des brouillons validés.',
      apiPath: '/api/v1/patientes & /api/v1/suivi',
      folderPath: 'src/app/features/agent',
    },
  },
  {
    path: 'rendez-vous',
    title: 'Rendez-vous & Vaccinations - SafeMama.AI',
    component: AgentRendezVousComponent,
    data: {
      screenCode: '05-06',
      screenTitle: 'Rendez-vous et vaccinations PEV',
      screenSubtitle: 'Gestion des présences, rattrapages et retards de rendez-vous.',
      apiPath: '/api/v1/rendezvous',
      folderPath: 'src/app/features/agent',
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
