import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { KpiStatCardComponent } from '../../../shared/components/kpi-stat-card/kpi-stat-card.component';
import { AuthService } from '../../../core/services/auth.service';
import { AgentService } from '../services/agent.service';
import { catchError, of } from 'rxjs';

const DRAFT_KEY = 'safemama_editorial_draft';

/**
 * 05-01 — Tableau de bord Agent de santé (maquette f-05-01).
 *
 * Greeting + KPI cards (4) + Consultations du jour + Alertes récentes
 * + bannière brouillons locaux.
 *
 * Honesty : les KPIs, les consultations du jour et les alertes récentes sont
 * calculés en base côté backend (GET /api/v1/agent/dashboard). Aucune donnée
 * inventée — valeurs manquantes affichées « — ».
 */
@Component({
  selector: 'app-agent-dashboard',
  standalone: true,
  imports: [RouterLink, StatusBadgeComponent, KpiStatCardComponent],
  template: `
    <header class="ad-head">
      <div class="ad-greeting">
        <p class="ad-kicker">Bonjour, {{ authService.currentUser()?.prenom ? 'Dr ' + authService.currentUser()?.prenom + ' !' : 'Agent !' }}</p>
        <p class="ad-sub">Voici le quotidien du CSPS · {{ todayLabel() }}</p>
      </div>
      <div class="ad-head__tags">
        @if (authService.currentUser()?.cspsNom; as cspsNom) {
          <app-status-badge tone="emerald" [dot]="true">CSPS de {{ cspsNom }}</app-status-badge>
        }
        @if (loading()) {
          <app-status-badge tone="teal">Chargement…</app-status-badge>
        } @else if (error()) {
          <app-status-badge tone="amber">Backend indisponible</app-status-badge>
        } @else {
          <app-status-badge tone="emerald" [dot]="true">Données réelles</app-status-badge>
        }
      </div>
    </header>

    <section class="ad-kpis" aria-label="Indicateurs clés">
      <app-kpi-stat-card
        label="Patientes suivies"
        [value]="kpis().patientes.value"
        [delta]="'du CSPS'"
        tone="emerald"
        link="/agent/patientes"
      >
        <span kpiIcon>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
        </span>
      </app-kpi-stat-card>

      <app-kpi-stat-card
        label="Consultations aujourd'hui"
        [value]="kpis().consultes.value"
        [delta]="'aujourd’hui'"
        tone="teal"
        link="/agent/rendez-vous"
      >
        <span kpiIcon>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
        </span>
      </app-kpi-stat-card>

      <app-kpi-stat-card
        label="Brouillons locaux"
        [value]="kpis().brouillons.value"
        [delta]="'Brouillons de l’assistant éditorial sur cet appareil'"
        tone="amber"
        link="/agent/conseils"
      >
        <span kpiIcon>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>
        </span>
      </app-kpi-stat-card>

      <app-kpi-stat-card
        label="Conseils publiés"
        [value]="kpis().publie.value"
        [delta]="'bibliothèque'"
        tone="blue"
        link="/agent/conseils"
      >
        <span kpiIcon>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>
        </span>
      </app-kpi-stat-card>
    </section>

    <section class="ad-grid" aria-label="Consultations et alertes du jour">
      <article class="ad-card">
        <header class="ad-card__head">
          <h3>Consultations du jour</h3>
          <a routerLink="/agent/rendez-vous" class="ad-card__link">Voir tout →</a>
        </header>
        @if (consultationsDuJour().length) {
          <ul class="ad-list">
            @for (c of consultationsDuJour(); track c.id) {
              <li class="ad-list__row">
                <span class="ad-list__avatar" aria-hidden="true">{{ c.prenom.charAt(0) }}</span>
                <div class="ad-list__body">
                  <b>{{ c.prenom }} {{ c.nom }}</b>
                  <span>{{ c.type }}@if (c.note) { — {{ c.note }}}</span>
                </div>
                <span class="ad-list__time">{{ c.heure }}</span>
              </li>
            }
          </ul>
        } @else {
          <p class="ad-empty">Aucune consultation aujourd’hui pour ce CSPS.</p>
        }
      </article>

      <article class="ad-card">
        <header class="ad-card__head">
          <h3>Alertes récentes</h3>
          <app-status-badge tone="red">{{ alertes().length }}</app-status-badge>
        </header>
        @if (alertes().length) {
          <ul class="ad-list">
            @for (a of alertes(); track a.rendezVousId) {
              <li class="ad-list__row ad-alert" [class.ad-alert--critique]="a.gravite === 'CRITIQUE'">
                <span class="ad-alert__tag" [class.is-critique]="a.gravite === 'CRITIQUE'">
                  {{ a.gravite === 'CRITIQUE' ? 'CRITIQUE' : 'MODÉRÉE' }}
                </span>
                <div class="ad-list__body">
                  <b>{{ a.prenom }} {{ a.nom }}</b>
                  <span>{{ a.resume }}</span>
                </div>
              </li>
            }
          </ul>
        } @else {
          <p class="ad-empty">Aucune alerte récente — aucune immunisation en alerte sur les 30 derniers jours.</p>
        }
      </article>
    </section>

    <aside class="ad-banner" aria-label="Brouillons locaux — assistant éditorial">
      <span class="ad-banner__icon" aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>
      </span>
      <b>{{ brouillonsLocals() > 0 ? brouillonsLocals() + ' brouillon' + (brouillonsLocals() > 1 ? 's' : '') + ' local' + (brouillonsLocals() > 1 ? 's' : '') + ' sur cet appareil' : 'Aucun brouillon local' }}</b>
      <a routerLink="/agent/conseils" class="ad-banner__link">Assistant éditorial →</a>
    </aside>
  `,
  styles: `
    .ad-head {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 20px;
      flex-wrap: wrap;

      .ad-head__tags {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
        align-items: center;
      }

      .ad-greeting {
        .ad-kicker {
          margin: 0;
          font-size: clamp(20px, 2vw, 26px);
          font-weight: 800;
          letter-spacing: -0.01em;
          color: var(--sm-ink);
        }

        .ad-sub {
          margin: 6px 0 0;
          color: var(--sm-muted);
          font-size: 14px;
        }
      }
    }

    .ad-kpis {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 14px;
    }

    .ad-grid {
      margin-top: 16px;
      display: grid;
      grid-template-columns: 1.3fr 1fr;
      gap: 14px;
    }

    .ad-card {
      background: #FFFFFF;
      border: 1px solid var(--sm-border);
      border-radius: var(--sm-radius-lg);
      box-shadow: var(--sm-shadow-card);
      padding: 18px 20px;

      &__head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 12px;
        gap: 12px;

        h3 {
          margin: 0;
          font-size: 16px;
          font-weight: 800;
          color: var(--sm-ink);
        }
      }

      &__link {
        font-size: 13px;
        font-weight: 700;
        color: var(--sm-teal-dark);
        text-decoration: none;

        &:hover {
          text-decoration: underline;
        }
      }
    }

    .ad-list {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .ad-empty {
      margin: 0;
      padding: 18px 4px 6px;
      font-size: 13px;
      color: var(--sm-muted);
      line-height: 1.55;
    }

    .ad-list__row {
      display: flex;
      align-items: center;
      gap: 12px;
      padding-bottom: 12px;
      border-bottom: 1px dashed var(--sm-border);

      &:last-child {
        padding-bottom: 0;
        border-bottom: 0;
      }
    }

    .ad-list__avatar {
      width: 42px;
      height: 42px;
      border-radius: 50%;
      background: var(--sm-teal-50);
      color: var(--sm-teal-dark);
      display: grid;
      place-items: center;
      font-weight: 800;
      font-size: 16px;
      flex-shrink: 0;
    }

    .ad-list__body {
      flex: 1;
      min-width: 0;

      b {
        display: block;
        font-size: 14px;
        color: var(--sm-ink);
      }

      span {
        display: block;
        font-size: 12px;
        color: var(--sm-muted);
        margin-top: 2px;
        line-height: 1.4;
      }
    }

    .ad-list__time {
      font-size: 12px;
      font-weight: 700;
      color: var(--sm-muted);
      font-variant-numeric: tabular-nums;
      flex-shrink: 0;
    }

    .ad-alert {
      flex-direction: row;
      padding-left: 14px;
      border-left: 4px solid var(--sm-amber-text);
      border-radius: 8px;
      background: var(--sm-amber-bg);
      padding: 10px 12px;

      &--critique {
        border-left-color: var(--sm-red-text);
        background: var(--sm-red-bg);
      }
    }

    .ad-alert__tag {
      width: 44px;
      min-height: 38px;
      border-radius: 8px;
      display: grid;
      place-items: center;
      font-size: 9px;
      font-weight: 800;
      letter-spacing: 0.05em;
      background: #FEF3C7;
      color: #B45309;
      flex-shrink: 0;

      &.is-critique {
        background: #FEE2E2;
        color: #B91C1C;
      }
    }

    .ad-banner {
      margin-top: 16px;
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 16px 18px;
      border-radius: var(--sm-radius-lg);
      background: var(--sm-amber-bg);
      border: 1px solid #FDE68A;
      color: #78350F;

      .ad-banner__icon {
        width: 44px;
        height: 44px;
        border-radius: 10px;
        background: #FDE68A;
        color: #B45309;
        display: grid;
        place-items: center;
        flex-shrink: 0;
      }

      b {
        font-size: 15px;
        flex: 1;
      }

      .ad-banner__link {
        font-weight: 800;
        color: #92400E;
        text-decoration: none;

        &:hover {
          text-decoration: underline;
        }
      }
    }

    @media (max-width: 980px) {
      .ad-kpis {
        grid-template-columns: repeat(2, 1fr);
      }
      .ad-grid {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 560px) {
      .ad-kpis {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class AgentDashboardComponent implements OnInit {
  protected readonly authService = inject(AuthService);
  private readonly agentService = inject(AgentService);

  /** Brouillon éditorial local (ce navigateur) — jamais affirmé réel. */
  protected readonly brouillonsLocals = signal<number>(0);

  protected readonly loading = signal<boolean>(true);
  protected readonly error = signal<string | null>(null);
  protected readonly data = signal<{
    patientesSuivies: number;
    consultationsAujourdHui: number;
    conseilsPublies: number;
    consultationsDuJour: { id: number; prenom: string; nom: string; type: string; note: string | null; heure: string | null }[];
    alertesRecentes: { rendezVousId: number; prenom: string; nom: string; gravite: 'CRITIQUE' | 'MODEREE'; resume: string; heure: string }[];
  } | null>(null);

  protected readonly kpis = computed(() => {
    const d = this.data();
    return {
      patientes: { value: d ? String(d.patientesSuivies) : '—' },
      consultes: { value: d ? String(d.consultationsAujourdHui) : '—' },
      brouillons: { value: String(this.brouillonsLocals()) },
      publie: { value: d ? String(d.conseilsPublies) : '—' },
    };
  });

  ngOnInit(): void {
    this.brouillonsLocals.set(this.countLocalDrafts());
    this.agentService.dashboard().pipe(
      catchError(() => of(null))
    ).subscribe((d) => {
      if (d) {
        this.data.set(d);
        this.loading.set(false);
        return;
      }
      this.error.set('Le backend n’a pas répondu — indicateurs indisponibles.');
      this.loading.set(false);
    });
  }

  protected readonly consultationsDuJour = computed(() => this.data()?.consultationsDuJour ?? []);
  protected readonly alertes = computed(() => this.data()?.alertesRecentes ?? []);

  /**
   * Nombre de brouillons locaux conservés sur cet appareil. Affiche 0 si
   * aucun brouillon n'est sauvegardé (source d'affichage : localStorage).
   */
  private countLocalDrafts(): number {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return 0;
      const d = JSON.parse(raw) as { titre?: string; contenu?: string } | null;
      return d?.titre && d?.contenu ? 1 : 0;
    } catch {
      return 0;
    }
  }

  protected todayLabel(): string {
    const d = new Date();
    const options: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
    const s = d.toLocaleDateString('fr-FR', options);
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
}
