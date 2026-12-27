import { Routes } from '@angular/router';
import { FeaturePlaceholderComponent } from '../../shared/components/feature-placeholder/feature-placeholder.component';

/**
 * Routes Communications & Rappels SMS/Vocaux (05-07 - Module 4).
 * Partagé entre ADMIN (/admin/communications) et AGENT_SANTE (/agent/communications).
 * Dossier dédié : src/app/features/communications/ (ZONGO Abdrafith).
 */
export const COMMUNICATIONS_ROUTES: Routes = [
  {
    path: '',
    title: 'Communications & Rappels - SafeMama.AI',
    component: FeaturePlaceholderComponent,
    data: {
      screenCode: '05-07',
      screenTitle: 'Communications et rappels SMS / Vocaux',
      screenSubtitle:
        'Envoi manuel, historique filtré, relance des échecs et supervision des fournisseurs.',
      apiPath: '/api/v1/communications',
      folderPath: 'src/app/features/communications',
    },
  },
];
