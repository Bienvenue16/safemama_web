import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ROLE_LABELS } from '../../../core/models/auth.models';
import { AuthService } from '../../../core/services/auth.service';
import { StatusBadgeComponent } from '../status-badge/status-badge.component';

@Component({
  selector: 'app-feature-placeholder',
  standalone: true,
  imports: [StatusBadgeComponent],
  template: `
    <section class="sm-page-header">
      <h1>{{ screenTitle }}</h1>
      <p>{{ screenSubtitle }}</p>
    </section>

    <article class="sm-card placeholder-card">
      <div class="placeholder-top">
        <app-status-badge tone="emerald" [dot]="true">
          Maquette {{ screenCode }}
        </app-status-badge>
        <app-status-badge tone="teal">
          API : {{ apiPath }}
        </app-status-badge>
      </div>

      <p class="placeholder-text">
        Cet écran est câblé dans le routage lazy-loaded et prêt à recevoir son implémentation
        métier complète dans le dossier <code>{{ folderPath }}</code>.
      </p>

      @if (authService.currentUser(); as user) {
        <dl class="session-summary">
          <div>
            <dt>Utilisateur connecté</dt>
            <dd>{{ user.prenom }} {{ user.nom }}</dd>
          </div>
          <div>
            <dt>Rôle vérifié</dt>
            <dd>{{ roleLabels[user.role] }}</dd>
          </div>
          <div>
            <dt>Téléphone</dt>
            <dd>{{ user.numeroTelephone }}</dd>
          </div>
          <div>
            <dt>CSPS / Village</dt>
            <dd>{{ user.cspsNom ?? user.village ?? 'Plateforme nationale' }}</dd>
          </div>
        </dl>
      }
    </article>
  `,
  styles: `
    .placeholder-card {
      display: flex;
      flex-direction: column;
      gap: 18px;
    }

    .placeholder-top {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
    }

    .placeholder-text {
      margin: 0;
      color: var(--sm-ink-soft);
      font-size: 15px;

      code {
        padding: 2px 7px;
        border-radius: 6px;
        background: var(--sm-emerald-soft);
        color: var(--sm-emerald);
        font-size: 13px;
        font-weight: 600;
      }
    }

    .session-summary {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
      gap: 14px;
      margin: 0;
      padding: 16px;
      border-radius: var(--sm-radius-md);
      background: #F8FAFC;
      border: 1px solid var(--sm-border);

      dt {
        font-size: 12px;
        font-weight: 600;
        color: var(--sm-muted);
        text-transform: uppercase;
        letter-spacing: 0.04em;
      }

      dd {
        margin: 4px 0 0;
        font-size: 14px;
        font-weight: 700;
        color: var(--sm-ink);
      }
    }
  `,
})
export class FeaturePlaceholderComponent {
  private readonly route = inject(ActivatedRoute);
  protected readonly authService = inject(AuthService);
  protected readonly roleLabels = ROLE_LABELS;

  protected readonly screenCode =
    (this.route.snapshot.data['screenCode'] as string | undefined) ?? 'SafeMama';
  protected readonly screenTitle =
    (this.route.snapshot.data['screenTitle'] as string | undefined) ?? 'Espace SafeMama';
  protected readonly screenSubtitle =
    (this.route.snapshot.data['screenSubtitle'] as string | undefined) ??
    'Module prêt pour le développement.';
  protected readonly apiPath =
    (this.route.snapshot.data['apiPath'] as string | undefined) ?? '/api/v1';
  protected readonly folderPath =
    (this.route.snapshot.data['folderPath'] as string | undefined) ?? 'src/app/features';
}
