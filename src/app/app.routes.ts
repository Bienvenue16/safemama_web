import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { roleGuard } from './core/guards/role.guard';
import { AccueilPublicComponent } from './features/auth/accueil-public/accueil-public.component';
import { ChangerMotDePasseComponent } from './features/auth/changer-mot-de-passe/changer-mot-de-passe.component';
import { ConnexionComponent } from './features/auth/connexion/connexion.component';
import { DesktopLayoutComponent } from './shared/layout/desktop-layout/desktop-layout.component';
import { WebLayoutComponent } from './shared/layout/web-layout/web-layout.component';

/**
 * Routage racine modulaire (lazy-loaded par espace métier).
 * Chaque développeur travaille dans son propre dossier src/app/features/<domaine>/
 * sans jamais créer de conflit sur ce fichier.
 */
export const routes: Routes = [
  // --- 02_Auth (écrans publics) ---
  {
    path: '',
    pathMatch: 'full',
    canActivate: [guestGuard],
    title: 'Accueil - SafeMama.AI',
    component: AccueilPublicComponent,
  },
  {
    path: 'connexion',
    canActivate: [guestGuard],
    title: 'Connexion - SafeMama.AI',
    component: ConnexionComponent,
    data: { mode: 'web' },
  },
  {
    path: 'connexion-centre',
    canActivate: [guestGuard],
    title: 'Connexion centre de santé - SafeMama.AI',
    component: ConnexionComponent,
    data: { mode: 'centre' },
  },
  {
    path: 'changer-mot-de-passe',
    canActivate: [authGuard],
    title: 'Changement de mot de passe - SafeMama.AI',
    component: ChangerMotDePasseComponent,
  },

  // --- 03_Patiente_Web (ZONGO Noufou) ---
  {
    path: 'patiente',
    canActivate: [authGuard, roleGuard('PATIENTE')],
    component: WebLayoutComponent,
    loadChildren: () =>
      import('./features/patiente/patiente.routes').then((m) => m.PATIENTE_ROUTES),
  },

  // --- 04_ASC_Web (ZONGO Abdrafith) ---
  {
    path: 'asc',
    canActivate: [authGuard, roleGuard('ASC')],
    component: WebLayoutComponent,
    loadChildren: () =>
      import('./features/asc/asc.routes').then((m) => m.ASC_ROUTES),
  },

  // --- 05_AgentSante_Desktop (ZONGO Noufou) ---
  {
    path: 'agent',
    canActivate: [authGuard, roleGuard('AGENT_SANTE')],
    component: DesktopLayoutComponent,
    loadChildren: () =>
      import('./features/agent/agent.routes').then((m) => m.AGENT_ROUTES),
  },

  // --- 06_Admin_Desktop (ZONGO Abdrafith) ---
  {
    path: 'admin',
    canActivate: [authGuard, roleGuard('ADMIN')],
    component: DesktopLayoutComponent,
    loadChildren: () =>
      import('./features/admin/admin.routes').then((m) => m.ADMIN_ROUTES),
  },

  // Fallback
  {
    path: '**',
    redirectTo: '',
  },
];
