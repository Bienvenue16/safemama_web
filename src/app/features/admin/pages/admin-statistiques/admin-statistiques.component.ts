import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { ToastService } from '../../../../core/services/toast.service';
import { KpiStatCardComponent } from '../../../../shared/components/kpi-stat-card/kpi-stat-card.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { SuiviCommunicationsAdminResponse } from '../../../communications/models/communication.models';
import { CommunicationApiService } from '../../../communications/services/communication-api.service';
import { ChatbotStats, Csps, StatistiquesGenerales } from '../../models/admin.models';
import { AdminApiService } from '../../services/admin-api.service';

@Component({
  selector: 'app-admin-statistiques',
  standalone: true,
  imports: [FormsModule, RouterLink, KpiStatCardComponent, StatusBadgeComponent],
  template: `
    <section class="sm-page-header">
      <h1>Tableau de bord administrateur</h1>
      <p>Indicateurs agrégés et anonymisés de la plateforme SafeMama</p>
    </section>

    <section class="sm-card filter-bar" aria-label="Filtres statistiques">
      <div class="filter-grid">
        <div class="filter-item">
          <label class="sm-label" for="stats-csps">Centre de santé (CSPS)</label>
          <select id="stats-csps" class="sm-select" [(ngModel)]="selectedCspsId">
            <option [ngValue]="null">Tous les CSPS</option>
            @for (csps of cspsList(); track csps.id) {
              <option [ngValue]="csps.id">{{ csps.nom }} ({{ csps.localite }})</option>
            }
          </select>
        </div>

        <div class="filter-item">
          <label class="sm-label" for="stats-debut">Du</label>
          <input id="stats-debut" type="date" class="sm-input" [(ngModel)]="dateDebut" />
        </div>

        <div class="filter-item">
          <label class="sm-label" for="stats-fin">Au</label>
          <input id="stats-fin" type="date" class="sm-input" [(ngModel)]="dateFin" />
        </div>

        <div class="filter-actions">
          <button type="button" class="sm-btn sm-btn-primary sm-btn-sm" (click)="chargerStats()">
            Filtrer
          </button>
          <button type="button" class="sm-btn sm-btn-ghost sm-btn-sm" (click)="reinitialiser()">
            Réinitialiser
          </button>
        </div>
      </div>
    </section>

    @if (suiviComms(); as comms) {
      @if (comms.alerteIncidentFournisseur) {
        <div class="sm-alert sm-alert-danger incident-alert" role="alert">
          <div>
            <strong>Incident fournisseur télécom détecté ({{ comms.incidentsNonResolus }} ouvert(s))</strong>
            <span>
              Un basculement secours ou une erreur passerelle demande votre attention dans la supervision des communications.
            </span>
          </div>
          <a routerLink="/admin/communications" class="sm-btn sm-btn-danger sm-btn-sm">
            Ouvrir la supervision
          </a>
        </div>
      }
    }

    @if (loading()) {
      <div class="sm-card state-box">
        <span class="sm-spinner" aria-hidden="true"></span>
        <span>Chargement des statistiques...</span>
      </div>
    } @else if (stats(); as s) {
      <section class="kpi-grid" aria-label="Indicateurs clés">
        <app-kpi-stat-card
          label="CSPS actifs"
          [value]="s.nombreCspsActifs"
          tone="emerald"
          link="/admin/csps"
        >
          <svg kpiIcon width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M12 10v6"/><path d="M9 13h6"/></svg>
        </app-kpi-stat-card>

        <app-kpi-stat-card
          label="Patientes inscrites"
          [value]="s.nombrePatientesInscrites"
          tone="teal"
          link="/admin/comptes"
        >
          <svg kpiIcon width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
        </app-kpi-stat-card>

        <app-kpi-stat-card
          label="Agents de santé actifs"
          [value]="s.nombreAgentsSanteActifs"
          tone="blue"
          link="/admin/comptes"
        >
          <svg kpiIcon width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
        </app-kpi-stat-card>

        <app-kpi-stat-card
          label="ASC actifs"
          [value]="s.nombreAscActifs"
          tone="amber"
          link="/admin/comptes"
        >
          <svg kpiIcon width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>
        </app-kpi-stat-card>
      </section>

      <section class="details-grid">
        <article class="sm-card">
          <div class="sm-card-header">
            <h2>Suivi des rendez-vous</h2>
            <app-status-badge tone="emerald">Anonymisé</app-status-badge>
          </div>

          <div class="presence-box">
            <div class="presence-row">
              <span>Rendez-vous enregistrés</span>
              <strong>{{ s.nombreRendezVous }}</strong>
            </div>

            <div class="presence-row">
              <span>Taux de présence confirmée</span>
              <strong>{{ formatPercent(s.tauxPresencePourcent) }}</strong>
            </div>

            <div class="progress-track" role="progressbar" [attr.aria-valuenow]="s.tauxPresencePourcent" aria-valuemin="0" aria-valuemax="100">
              <div class="progress-fill" [style.width.%]="clampPercent(s.tauxPresencePourcent)"></div>
            </div>
          </div>

          <p class="sm-hint">
            Aucune donnée nominative n'est exposée sur ce tableau de bord afin de préserver la confidentialité des patientes.
          </p>
        </article>

        <article class="sm-card">
          <div class="sm-card-header">
            <h2>Passerelles SMS &amp; Appels</h2>
            <a routerLink="/admin/communications" class="sm-btn sm-btn-ghost sm-btn-sm">
              Détails
            </a>
          </div>

          @if (suiviComms(); as c) {
            <div class="comms-mini">
              <div class="comms-pill">
                <span>Envoyés</span>
                <strong>{{ c.envoyes }}</strong>
              </div>
              <div class="comms-pill">
                <span>Programmés</span>
                <strong>{{ c.programmes }}</strong>
              </div>
              <div class="comms-pill comms-pill--danger">
                <span>Échecs</span>
                <strong>{{ c.echecs }}</strong>
              </div>
              <div class="comms-pill comms-pill--amber">
                <span>Basculements BBG</span>
                <strong>{{ c.basculementsSecours }}</strong>
              </div>
            </div>

            <p class="sm-hint">
              Mode d'exécution actif : <strong>{{ c.modeExecution }}</strong>
            </p>
          } @else {
            <p class="sm-hint">Statistiques de communication indisponibles pour le moment.</p>
          }
        </article>
      </section>

      @if (chatbotStats(); as cb) {
        <section class="details-grid" aria-label="Statistiques du chatbot éducatif">
          <article class="sm-card">
            <div class="sm-card-header">
              <h2>Activité Chatbot &amp; Gravité</h2>
              <app-status-badge tone="teal">{{ cb.totalMessages }} message(s)</app-status-badge>
            </div>

            <div class="comms-mini">
              <div class="comms-pill">
                <span>Sessions</span>
                <strong>{{ cb.totalSessions }}</strong>
              </div>
              <div class="comms-pill comms-pill--amber">
                <span>Orientations CSPS</span>
                <strong>{{ cb.totalOrientationsCsps }} ({{ formatPercent(cb.tauxOrientationCsps) }})</strong>
              </div>
            </div>

            <div class="bars-list">
              @for (row of gravityRows(); track row.code) {
                <div class="bar-row">
                  <span>{{ row.label }}</span>
                  <div class="progress-track">
                    <div class="progress-fill" [class]="'progress-fill bar-' + row.tone" [style.width.%]="row.percent"></div>
                  </div>
                  <strong>{{ row.count }}</strong>
                </div>
              }
            </div>
          </article>

          <article class="sm-card">
            <div class="sm-card-header">
              <h2>Thèmes fréquents</h2>
              <app-status-badge tone="emerald">Anonymisé</app-status-badge>
            </div>

            @if (themeRows().length === 0) {
              <p class="sm-hint">Aucun thème enregistré sur le chatbot pour l'instant.</p>
            } @else {
              <div class="themes-grid">
                @for (t of themeRows(); track t.label) {
                  <div class="theme-box">
                    <strong>{{ t.count }}</strong>
                    <span>{{ t.label }}</span>
                  </div>
                }
              </div>
            }
          </article>
        </section>
      }

      <section class="sm-card quick-links" aria-label="Accès rapides administration">
        <div class="sm-card-header">
          <h2>Actions d'administration</h2>
        </div>
        <div class="quick-grid">
          <a routerLink="/admin/comptes" class="quick-tile">
            <strong>Comptes utilisateurs</strong>
            <span>Créer, modifier ou désactiver un compte</span>
          </a>
          <a routerLink="/admin/csps" class="quick-tile">
            <strong>Centres CSPS</strong>
            <span>Gérer le référentiel des centres de santé</span>
          </a>
          <a routerLink="/admin/regles-calendrier" class="quick-tile">
            <strong>Calendrier CPN</strong>
            <span>Publier une nouvelle version des règles</span>
          </a>
          <a routerLink="/admin/journaux-acces" class="quick-tile">
            <strong>Journal d'accès</strong>
            <span>Consulter l'audit de sécurité</span>
          </a>
          <a routerLink="/admin/moderation" class="quick-tile">
            <strong>Modération conseils</strong>
            <span>Publier ou dépublier les guides RAG</span>
          </a>
          <a routerLink="/admin/communications" class="quick-tile">
            <strong>Communications</strong>
            <span>Superviser Orange SMS, BBG et Plivo</span>
          </a>
        </div>
      </section>
    }
  `,
  styles: `
    .filter-bar {
      margin-bottom: 18px;
      padding: 18px 20px;
    }

    .filter-grid {
      display: grid;
      grid-template-columns: 1.5fr 1fr 1fr auto;
      gap: 14px;
      align-items: end;
    }

    .filter-item {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .filter-actions {
      display: flex;
      gap: 8px;
    }

    .incident-alert {
      margin-bottom: 18px;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
    }

    .state-box {
      display: flex;
      align-items: center;
      gap: 12px;
      color: var(--sm-muted);
    }

    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 16px;
      margin-bottom: 18px;
    }

    .details-grid {
      display: grid;
      grid-template-columns: 1.2fr 1fr;
      gap: 16px;
      margin-bottom: 18px;
    }

    .presence-box {
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin-bottom: 14px;
    }

    .presence-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 14px;
      color: var(--sm-ink-soft);

      strong {
        font-size: 18px;
        color: var(--sm-emerald);
      }
    }

    .progress-track {
      height: 12px;
      border-radius: 999px;
      background: #E8F0EC;
      overflow: hidden;
    }

    .progress-fill {
      height: 100%;
      border-radius: 999px;
      background: linear-gradient(90deg, var(--sm-teal), var(--sm-green));
      transition: width 0.25s ease;
    }

    .comms-mini {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
      margin-bottom: 12px;
    }

    .comms-pill {
      padding: 12px 14px;
      border-radius: 12px;
      background: var(--sm-emerald-bg);

      span {
        display: block;
        font-size: 12px;
        color: var(--sm-muted);
      }

      strong {
        font-size: 22px;
        color: var(--sm-emerald);
      }
    }

    .comms-pill--danger {
      background: var(--sm-red-bg);
      strong {
        color: var(--sm-red-text);
      }
    }

    .comms-pill--amber {
      background: var(--sm-amber-bg);
      strong {
        color: var(--sm-amber-text);
      }
    }

    .bars-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-top: 8px;
    }

    .bar-row {
      display: grid;
      grid-template-columns: 95px 1fr 40px;
      align-items: center;
      gap: 10px;
      font-size: 13px;
      color: var(--sm-ink-soft);

      strong {
        text-align: right;
        color: var(--sm-ink);
      }
    }

    .bar-red { background: var(--sm-red); }
    .bar-amber { background: var(--sm-amber); }
    .bar-teal { background: var(--sm-teal); }
    .bar-neutral { background: #94A3B8; }

    .themes-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }

    .theme-box {
      padding: 12px 14px;
      border-radius: 12px;
      background: var(--sm-emerald-bg);

      strong {
        display: block;
        font-size: 20px;
        color: var(--sm-emerald);
      }

      span {
        font-size: 13px;
        color: var(--sm-ink-soft);
      }
    }

    .quick-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px;
    }

    .quick-tile {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 16px;
      border-radius: 12px;
      border: 1px solid var(--sm-border);
      background: #F8FBFA;
      text-decoration: none;
      transition: border-color 0.15s ease, background-color 0.15s ease;

      strong {
        color: var(--sm-emerald);
        font-size: 15px;
      }

      span {
        color: var(--sm-muted);
        font-size: 13px;
      }

      &:hover {
        border-color: var(--sm-teal-dark);
        background: var(--sm-emerald-soft);
      }
    }

    @media (max-width: 1080px) {
      .kpi-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      .filter-grid,
      .details-grid {
        grid-template-columns: 1fr;
      }
      .quick-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 600px) {
      .kpi-grid,
      .quick-grid {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class AdminStatistiquesComponent implements OnInit {
  private readonly adminApi = inject(AdminApiService);
  private readonly commApi = inject(CommunicationApiService);
  private readonly authService = inject(AuthService);
  private readonly toast = inject(ToastService);

  protected readonly cspsList = signal<Csps[]>([]);
  protected readonly stats = signal<StatistiquesGenerales | null>(null);
  protected readonly suiviComms = signal<SuiviCommunicationsAdminResponse | null>(null);
  protected readonly chatbotStats = signal<ChatbotStats | null>(null);
  protected readonly loading = signal(false);

  protected readonly gravityRows = computed(() => {
    const map = this.chatbotStats()?.repartitionGravite ?? {};
    const items = [
      { code: 'CRITIQUE', label: 'Critique', tone: 'red', count: map['CRITIQUE'] ?? 0 },
      { code: 'MODEREE', label: 'Modérée', tone: 'amber', count: map['MODEREE'] ?? 0 },
      { code: 'FAIBLE', label: 'Faible', tone: 'teal', count: map['FAIBLE'] ?? 0 },
      { code: 'AUCUN', label: 'Standard', tone: 'neutral', count: map['AUCUN'] ?? 0 },
    ];
    const total = items.reduce((acc, item) => acc + item.count, 0) || 1;
    return items.map((item) => ({
      ...item,
      percent: Math.round((item.count / total) * 100),
    }));
  });

  protected readonly themeRows = computed(() => {
    const map = this.chatbotStats()?.themesFrequents ?? {};
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([label, count]) => ({ label, count }));
  });

  protected selectedCspsId: number | null = null;
  protected dateDebut = '';
  protected dateFin = '';

  ngOnInit(): void {
    this.adminApi.listerCsps(false).subscribe({
      next: (list) => this.cspsList.set(list),
    });
    this.adminApi.consulterChatbotStats().subscribe({
      next: (cb) => this.chatbotStats.set(cb),
      error: () => this.chatbotStats.set(null),
    });
    this.chargerStats();
  }

  protected chargerStats(): void {
    this.loading.set(true);
    const debutIso = this.dateDebut ? `${this.dateDebut}T00:00:00Z` : null;
    const finIso = this.dateFin ? `${this.dateFin}T23:59:59Z` : null;

    this.adminApi
      .consulterStatistiques(this.selectedCspsId, debutIso, finIso)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (data) => this.stats.set(data),
        error: (err: unknown) => {
          this.toast.error(this.authService.parseError(err).message);
        },
      });

    this.commApi.consulterSuiviAdmin(this.selectedCspsId, debutIso, finIso).subscribe({
      next: (comms) => this.suiviComms.set(comms),
      error: () => this.suiviComms.set(null),
    });
  }

  protected reinitialiser(): void {
    this.selectedCspsId = null;
    this.dateDebut = '';
    this.dateFin = '';
    this.chargerStats();
  }

  protected clampPercent(value: number): number {
    return Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  }

  protected formatPercent(value: number): string {
    return `${this.clampPercent(value).toFixed(1)} %`;
  }
}
