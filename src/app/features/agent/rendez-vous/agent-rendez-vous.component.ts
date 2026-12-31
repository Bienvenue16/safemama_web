import { Component, OnInit, inject, signal } from '@angular/core';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { catchError, of } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../../core/services/toast.service';
import { AuthService } from '../../../core/services/auth.service';
import { AgentService } from '../services/agent.service';
import { RendezVous, GroupeVaccinalResume, RendezVousNonJointe } from '../models/agent.models';

function todayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDaysIso(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d + days);
  const yy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

type StatutFilter = 'tous' | 'confirme' | 'present' | 'rattrapage' | 'absent' | 'en-attente';

/**
 * 05-06 — Rendez-vous & rattrapages (maquette scaffold, données simulées).
 *
 * Table des rendez-vous CPN/vaccinations du CSPS + actions
 * (Confirmer / Marquer présent / Planifier rattrapage).
 * Lecture réelle — GET /api/v1/rendezvous (rendez-vous du CSPS de l'agent).
 */
@Component({
  selector: 'app-agent-rendez-vous',
  standalone: true,
  imports: [StatusBadgeComponent, FormsModule],
  template: `
    <header class="rv-head">
      <div>
        <h2>Rendez-vous &amp; vaccinations</h2>
        <p>Gestion des présences, rattrapages et retards de rendez-vous.</p>
      </div>
      @if (loading()) {
        <span class="rv-badge">Chargement…</span>
      } @else if (loadError()) {
        <span class="rv-badge">Backend indisponible</span>
      } @else {
        <span class="rv-badge rv-badge--real">Réel · backend</span>
      }
    </header>

    <div class="sm-chips rv-chips" role="group" aria-label="Filtrer les rendez-vous">
      @for (f of FILTERS; track f.id) {
        <button
          class="sm-chip"
          [class.active]="filter() === f.id"
          type="button"
          (click)="setFilter(f.id)"
          [attr.aria-pressed]="filter() === f.id"
        >{{ f.label }}</button>
      }
    </div>

    <div class="rv-list">
      @for (r of filtered(); track r.id) {
        <article class="rv-card">
          <header class="rv-card__head">
            <div class="rv-card__patient">
              <span class="rv-card__avatar" aria-hidden="true">{{ r.patiente.prenom.charAt(0) }}</span>
              <div>
                <b>{{ r.patiente.prenom }} {{ r.patiente.nom }}</b>
                <span>{{ r.type }}@if (r.typeVaccin) { — {{ r.typeVaccin }}}</span>
              </div>
            </div>
            @switch (r.statut) {
              @case ('confirme') { <app-status-badge tone="teal" [dot]="true">Confirmé</app-status-badge> }
              @case ('present') { <app-status-badge tone="green" [dot]="true">Présente</app-status-badge> }
              @case ('rattrapage') { <app-status-badge tone="amber" [dot]="true">Rattrapage</app-status-badge> }
              @case ('absent') { <app-status-badge tone="red" [dot]="true">Absente</app-status-badge> }
              @default { <app-status-badge tone="blue" [dot]="true">En attente</app-status-badge> }
            }
          </header>

          <div class="rv-card__meta">
            <span class="rv-card__date">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
              {{ r.dateHeure }}
            </span>
            @if (r.notes) {
              <span class="rv-card__note">{{ r.notes }}</span>
            }
          </div>

          <footer class="rv-card__actions">
            @switch (r.statut) {
              @case ('confirme') {
                <button class="sm-btn sm-btn-teal rv-btn" type="button" (click)="markPresent(r)">Marquer présente</button>
                <button class="sm-btn sm-btn-outline rv-btn" type="button" (click)="planRattrapage(r)">Planifier rattrapage</button>
              }
              @case ('present') {
                <button class="sm-btn sm-btn-outline rv-btn" type="button" (click)="planRattrapage(r)">Planifier rattrapage</button>
              }
              @case ('absent') {
                <button class="sm-btn sm-btn-coral rv-btn" type="button" (click)="planRattrapage(r)">Planifier rattrapage</button>
              }
              @default {
                <button class="sm-btn sm-btn-teal rv-btn" type="button" (click)="confirm(r)">Confirmer présence</button>
                <button class="sm-btn sm-btn-outline rv-btn" type="button" (click)="planRattrapage(r)">Planifier rattrapage</button>
              }
            }
          </footer>
        </article>
      }

      @if (loading()) {
        <div class="rv-empty">
          <p>Chargement des rendez-vous…</p>
        </div>
      } @else if (!loadError() && !filtered().length) {
        <div class="rv-empty">
          <p>Aucun rendez-vous pour ce filtre.</p>
        </div>
      }
    </div>

    @if (loadError()) {
      <p class="rv-demo-note">{{ loadError() }} — la confirmation et le rattrapage restent réels pour les rendez-vous en base.</p>
    }

    <!-- ============ Groupes vaccinaux (8-10 doses) ============ -->
    <section class="rv-groupe" aria-label="Groupe vaccinal du CSPS">
      <header class="rv-groupe__head">
        <div>
          <h3>Groupe vaccinal du CSPS</h3>
          <p>8 confirmées minimum pour un flacon de 10 doses — affichage du seuil réel (TAILLE_MIN_GROUPE 8 / CAPACITE_FLACON 10).</p>
        </div>
      </header>

      <form class="rv-groupe__form" (submit)="calculerGroupe(); $event.preventDefault()">
        <label class="sm-label">Vaccin (PEV)
          <select class="sm-select" [(ngModel)]="groupe.typeVaccin" name="groupeType" aria-label="Type de vaccin">
            <option value="">Tous</option>
            @for (v of VACCIN_OPTIONS; track v) {
              <option [value]="v">{{ v }}</option>
            }
          </select>
        </label>
        <label class="sm-label">Du
          <input class="sm-input" type="date" [(ngModel)]="groupe.dateDebut" name="groupeDateDebut" required />
        </label>
        <label class="sm-label">Au
          <input class="sm-input" type="date" [(ngModel)]="groupe.dateFin" name="groupeDateFin" required />
        </label>
        <button class="sm-btn sm-btn-teal" type="submit" [disabled]="groupeLoading() || !authService.currentUser()?.cspsId">
          @if (groupeLoading()) { Calcul… } @else { Calculer le groupe }
        </button>
      </form>

      @if (!authService.currentUser()?.cspsId) {
        <p class="rv-groupe__note">Aucun CSPS associé au compte — configurez votre profil pour calculer le groupe vaccinal.</p>
      }

      @if (groupeResult(); as g) {
        <article class="rv-groupe__result" [class.rv-groupe__result--ok]="g.flaconOptimise" [class.rv-groupe__result--wait]="!g.flaconOptimise">
          <div class="rv-groupe__kpi">
            <span class="rv-groupe__kpi-label">Éligibles</span>
            <b>{{ g.effectifEligible }}</b>
          </div>
          <div class="rv-groupe__kpi">
            <span class="rv-groupe__kpi-label">Confirmées</span>
            <b>{{ g.effectifConfirme }}</b>
          </div>
          <div class="rv-groupe__kpi">
            <span class="rv-groupe__kpi-label">Minimum / flacon</span>
            <b>{{ g.minimumFlacon }} / 10</b>
          </div>
          <div class="rv-groupe__kpi">
            <span class="rv-groupe__kpi-label">Flacon</span>
            <b [class.rv-groupe__kpi-ok]="g.flaconOptimise" [class.rv-groupe__kpi-wait]="!g.flaconOptimise">
              {{ g.flaconOptimise ? 'Optimisé' : 'En attente' }}
            </b>
          </div>
        </article>
        <p class="rv-groupe__message">{{ g.messageAlerte }}</p>
        <small class="rv-groupe__source">{{ 'Résultat réel — backend safemama-api.' }}</small>
      }
    </section>

    <!-- ============ Non jointes ASC (réel) ============ -->
    <section class="rv-nonjointes" aria-label="Rendez-vous non jointes à transmettre à l'agent ASC">
      <header class="rv-nonjointes__head">
        <div>
          <h3>Non jointes ASC ({{ nonJointes().length }})</h3>
          <p>Rendez-vous non jointes du CSPS — endpoint réel GET /api/v1/rendezvous/asc/non-jointes.</p>
        </div>
        <button class="sm-btn sm-btn-outline" type="button" (click)="loadNonJointesAsc()" [disabled]="nonJointesLoading()">
          @if (nonJointesLoading()) { Chargement… } @else { Actualiser }
        </button>
      </header>

      @if (!authService.currentUser()?.cspsId) {
        <p class="rv-groupe__note">Aucun CSPS associé au compte — impossible de charger les non jointes.</p>
      } @else if (nonJointesError()) {
        <p class="rv-groupe__note">{{ nonJointesError() }}</p>
      } @else if (nonJointes().length) {
        <ul class="rv-nonjointes__list">
          @for (nj of nonJointes(); track nj.id) {
            <li class="rv-nonjointes__item">
              <span class="rv-nonjointes__id">#{{ nj.id }}</span>
              <span class="rv-nonjointes__when">{{ formatDateHeure(nj.dateHeurePrevue) }}</span>
              <span class="rv-nonjointes__type">{{ nj.typeRendezVous }}</span>
              <app-status-badge tone="amber" [dot]="true">NON_JOINTE</app-status-badge>
              @if (nj.transmisAsc) {
                <app-status-badge tone="green">Transmise</app-status-badge>
              }
            </li>
          }
        </ul>
      } @else if (nonJointesLoaded()) {
        <p class="rv-groupe__note">Aucune non jointe pour ce CSPS — tout est confirmé.</p>
      } @else {
        <p class="rv-groupe__note">Chargement des non jointes…</p>
      }
    </section>
  `,
  styles: `
    .rv-head {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
      margin-bottom: 16px;

      h2 {
        margin: 0;
        font-size: 22px;
        font-weight: 800;
        letter-spacing: -0.01em;
        color: var(--sm-ink);
      }

      p {
        margin: 6px 0 0;
        color: var(--sm-muted);
        font-size: 14px;
      }
    }

    .rv-badge {
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      color: var(--sm-amber-text);
      background: var(--sm-amber-bg);
      border: 1px solid #FDE68A;
      padding: 6px 12px;
      border-radius: 999px;
      white-space: nowrap;
    }

    .rv-chips {
      margin-bottom: 16px;
      flex-wrap: wrap;
    }

    .rv-list {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
    }

    .rv-card {
      background: #FFFFFF;
      border: 1px solid var(--sm-border);
      border-radius: var(--sm-radius-lg);
      box-shadow: var(--sm-shadow-card);
      padding: 16px 18px;
      display: flex;
      flex-direction: column;
      gap: 14px;

      &__head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }

      &__patient {
        display: flex;
        align-items: center;
        gap: 12px;
        min-width: 0;

        b { display: block; color: var(--sm-ink); font-size: 15px; line-height: 1.3; }
        span:last-child { display: block; color: var(--sm-muted); font-size: 12px; margin-top: 2px; }
      }

      &__avatar {
        width: 44px;
        height: 44px;
        border-radius: 50%;
        background: var(--sm-teal-50);
        color: var(--sm-teal-dark);
        display: grid;
        place-items: center;
        font-weight: 800;
        font-size: 17px;
        flex-shrink: 0;
      }

      &__meta {
        display: flex;
        flex-direction: column;
        gap: 6px;

        .rv-card__date {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          color: var(--sm-ink-soft);
          font-size: 13px;
          font-weight: 600;

          svg { color: var(--sm-teal-dark); }
        }

        .rv-card__note {
          font-size: 12px;
          color: var(--sm-muted);
          line-height: 1.45;
        }
      }

      &__actions {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
        margin-top: auto;
        padding-top: 12px;
        border-top: 1px dashed var(--sm-border);
      }
    }

    .rv-btn {
      flex: 1;
      min-height: 42px;
      font-size: 13px;
    }

    .rv-demo-note {
      margin: 14px 0 0;
      padding: 12px 16px;
      background: var(--sm-amber-bg);
      border: 1px solid #FDE68A;
      border-radius: var(--sm-radius-md);
      color: var(--sm-amber-text);
      font-size: 12.5px;
      font-weight: 600;
      line-height: 1.5;
    }

    .rv-empty {
      grid-column: 1 / -1;
      text-align: center;
      padding: 36px 24px;
      background: #FFFFFF;
      border-radius: var(--sm-radius-md);
      border: 1px dashed var(--sm-border-strong);

      p { color: var(--sm-muted); margin: 0; }
    }

    /* ===== Groupes vaccinaux ===== */
    .rv-groupe {
      margin-top: 26px;
      background: #FFFFFF;
      border: 1px solid var(--sm-border);
      border-radius: var(--sm-radius-lg);
      box-shadow: var(--sm-shadow-card);
      padding: 18px 20px;
    }

    .rv-groupe__head h3 {
      margin: 0;
      font-size: 16px;
      font-weight: 800;
      color: var(--sm-ink);
    }

    .rv-groupe__head p {
      margin: 4px 0 0;
      font-size: 12.5px;
      color: var(--sm-muted);
      line-height: 1.5;
    }

    .rv-groupe__form {
      display: grid;
      grid-template-columns: 1.4fr 1fr 1fr auto;
      gap: 12px;
      align-items: end;
      margin-top: 14px;
    }

    .rv-groupe__form .sm-label { display: flex; flex-direction: column; gap: 6px; }

    .rv-groupe__note {
      margin: 12px 0 0;
      font-size: 12.5px;
      color: var(--sm-muted);
      padding: 10px 14px;
      background: #F1F5F9;
      border-radius: var(--sm-radius-md);
    }

    .rv-groupe__result {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
      margin-top: 16px;
      padding: 12px;
      border-radius: var(--sm-radius-md);
      border: 1px dashed var(--sm-border-strong);
    }

    .rv-groupe__result--ok {
      background: var(--sm-emerald-soft);
      border-color: #BBF7D0;
    }

    .rv-groupe__result--wait {
      background: var(--sm-amber-bg);
      border-color: #FDE68A;
    }

    .rv-groupe__kpi {
      text-align: center;
      padding: 8px 4px;

      b { display: block; font-size: 22px; font-weight: 800; color: var(--sm-ink); line-height: 1.1; }
    }

    .rv-groupe__kpi-label {
      display: block;
      font-size: 10.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--sm-muted);
      margin-bottom: 4px;
    }

    .rv-groupe__kpi-ok { color: var(--sm-green-text); }
    .rv-groupe__kpi-wait { color: var(--sm-amber-text); }

    .rv-groupe__message {
      margin: 12px 0 0;
      font-size: 13px;
      font-weight: 700;
      color: var(--sm-ink);
      line-height: 1.5;
    }

    .rv-groupe__source {
      display: block;
      margin-top: 10px;
      font-size: 11.5px;
      color: var(--sm-muted);
      font-style: italic;
    }

    /* ===== Non jointes ASC (réel) ===== */
    .rv-nonjointes {
      margin-top: 26px;
      background: #FFFFFF;
      border: 1px solid var(--sm-border);
      border-radius: var(--sm-radius-lg);
      box-shadow: var(--sm-shadow-card);
      padding: 18px 20px;
    }

    .rv-nonjointes__head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;

      h3 { margin: 0; font-size: 16px; font-weight: 800; color: var(--sm-ink); }
      p { margin: 4px 0 0; font-size: 12.5px; color: var(--sm-muted); line-height: 1.5; }
    }

    .rv-nonjointes__list {
      list-style: none;
      padding: 0;
      margin: 14px 0 0;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .rv-nonjointes__item {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
      padding: 12px 14px;
      border: 1px dashed var(--sm-border-strong);
      border-radius: var(--sm-radius-md);
      background: #FBFCFD;

      .rv-nonjointes__id { font-weight: 800; color: var(--sm-ink); }
      .rv-nonjointes__when { color: var(--sm-ink-soft); font-weight: 600; }
      .rv-nonjointes__type { color: var(--sm-muted); font-size: 12px; text-transform: uppercase; letter-spacing: 0.04em; }
    }

    @media (max-width: 860px) {
      .rv-list { grid-template-columns: 1fr; }
      .rv-groupe__form { grid-template-columns: 1fr 1fr; }
      .rv-groupe__result { grid-template-columns: repeat(2, 1fr); }
    }
  `,
})
export class AgentRendezVousComponent implements OnInit {
  private readonly agentService = inject(AgentService);
  private readonly toast = inject(ToastService);
  protected readonly authService = inject(AuthService);

  /** Valeurs PEV attendues par le backend (enum TypeVaccinPev) — affichées telles quelles. */
  protected readonly VACCIN_OPTIONS = [
    'VPO 0', 'BCG',
    'DTC-HepB-Hib 1', 'VPO 1', 'Pneumo 1', 'Rota 1',
    'DTC-HepB-Hib 2', 'VPO 2', 'Pneumo 2', 'Rota 2',
    'DTC-HepB-Hib 3', 'VPO 3', 'Pneumo 3', 'Rota 3', 'VPI',
    'RR1', 'VAA', 'RR2',
    'VAT 1', 'VAT 2', 'VAT 3', 'VAT 4', 'VAT 5',
  ];

  /* ---- Groupes vaccinaux ---- */
  protected groupe = {
    typeVaccin: '',
    dateDebut: todayIso(),
    dateFin: addDaysIso(todayIso(), 7),
  };
  protected readonly groupeLoading = signal(false);
  protected readonly groupeResult = signal<GroupeVaccinalResume | null>(null);
  protected readonly groupeSource = signal<'demo' | 'real'>('real');

  /* Non jointes ASC (réel) */
  protected readonly nonJointes = signal<RendezVousNonJointe[]>([]);
  protected readonly nonJointesLoading = signal(false);
  protected readonly nonJointesLoaded = signal(false);
  protected readonly nonJointesError = signal<string | null>(null);

  protected readonly FILTERS: { id: StatutFilter; label: string }[] = [
    { id: 'tous', label: 'Tous' },
    { id: 'confirme', label: 'Confirmés' },
    { id: 'present', label: 'Présentes' },
    { id: 'rattrapage', label: 'Rattrapages' },
    { id: 'absent', label: 'Absentes' },
    { id: 'en-attente', label: 'En attente' },
  ];

  protected readonly rendezVous = signal<RendezVous[]>([]);
  protected readonly filter = signal<StatutFilter>('tous');
  protected readonly loading = signal(false);
  protected readonly loadError = signal<string | null>(null);

  protected readonly filtered = () => {
    const f = this.filter();
    return this.rendezVous().filter((r) => {
      if (f === 'tous') return true;
      return r.statut === f;
    });
  };

  ngOnInit(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.agentService.listRendezVous().subscribe({
      next: (list) => {
        this.rendezVous.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.rendezVous.set([]);
        this.loading.set(false);
        this.loadError.set('Impossible de charger les rendez-vous — vérifiez le backend.');
      },
    });
    this.loadNonJointesAsc();
  }

  /**
   * GET /api/v1/rendezvous/asc/non-jointes?cspsId= — non jointes du CSPS (réel).
   * Aucun fallback : si l'endpoint est indisponible, on affiche l'erreur.
   */
  protected loadNonJointesAsc(): void {
    const cspsId = this.authService.currentUser()?.cspsId;
    if (!cspsId) {
      this.nonJointes.set([]);
      this.nonJointesLoaded.set(true);
      this.nonJointesError.set(null);
      return;
    }
    this.nonJointesLoading.set(true);
    this.nonJointesError.set(null);
    this.agentService
      .listNonJointesAsc(cspsId)
      .pipe(catchError(() => of(null as RendezVousNonJointe[] | null)))
      .subscribe((list) => {
        this.nonJointesLoading.set(false);
        this.nonJointesLoaded.set(true);
        if (list === null) {
          this.nonJointes.set([]);
          this.nonJointesError.set('Endpoint /rendezvous/asc/non-jointes indisponible — vérifiez le backend.');
          return;
        }
        this.nonJointes.set(list);
      });
  }

  /** Formatage local « JJ/MM/AAAA HH:mm » — aucune fabrication de date. */
  protected formatDateHeure(iso: string | null | undefined): string {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }


  protected setFilter(f: StatutFilter): void {
    this.filter.set(f);
  }

  protected confirm(r: RendezVous): void {
    const realId = Number(r.id);
    if (isNaN(realId)) return;
    this.agentService
      .confirmerRendezVous(realId, true)
      .pipe(catchError(() => of(null)))
      .subscribe((res) => {
        if (res !== null) {
          this.updateStatut(r.id, 'confirme');
          this.toast.success('Rendez-vous confirmé (backend).', 'Confirmation');
          return;
        }
        this.toast.error(
          'Le backend n’a pas répondu — la confirmation n’a pas été enregistrée.',
          'Confirmation impossible'
        );
      });
  }

  protected markPresent(r: RendezVous): void {
    // Le backend n'expose pas d'action « marquer présente » distincte :
    // confirmer la présence via POST /confirmer?jointe=true est l'action
    // réelle (AGENT_SANTE).
    const realId = Number(r.id);
    if (isNaN(realId)) return;
    this.agentService
      .confirmerRendezVous(realId, true)
      .pipe(catchError(() => of(null)))
      .subscribe((res) => {
        if (res !== null) {
          this.updateStatut(r.id, 'present');
          this.toast.success('Rendez-vous confirmé (backend).', 'Présente');
          return;
        }
        this.toast.error(
          'Le backend n’a pas répondu — la présence n’a pas été enregistrée.',
          'Confirmation impossible'
        );
      });
  }

  protected planRattrapage(r: RendezVous): void {
    const realId = Number(r.id);
    if (isNaN(realId)) return;
    this.agentService
      .planifierRattrapage(realId)
      .pipe(catchError(() => of(null)))
      .subscribe((res) => {
        if (res !== null) {
          this.updateStatut(r.id, 'rattrapage');
          this.toast.info('Rattrapage planifié (backend).', 'Rattrapage');
          return;
        }
        this.toast.error(
          'Le backend n’a pas répondu — le rattrapage n’a pas été planifié.',
          'Rattrapage impossible'
        );
      });
  }

  /** Groupe vaccinal CSPS — backend GET /rendezvous/vaccination/groupe (8 min. / flacon 10). */
  protected calculerGroupe(): void {
    const g = this.groupe;
    const cspsId = this.authService.currentUser()?.cspsId;
    if (!cspsId) {
      this.toast.warning('Aucun CSPS associé au compte.', 'Groupe vaccinal');
      return;
    }
    this.groupeLoading.set(true);
    this.agentService
      .groupeVaccinal({
        cspsId,
        typeVaccin: g.typeVaccin || null,
        dateDebut: g.dateDebut,
        dateFin: g.dateFin,
      })
      .pipe(catchError(() => of(null as GroupeVaccinalResume | null)))
      .subscribe((res) => {
        this.groupeLoading.set(false);
        if (res) {
          this.groupeResult.set(res);
          this.groupeSource.set('real');
          return;
        }
        // Backend indisponible — afficher l'erreur, aucune donnée d'exemple
        this.groupeResult.set(null);
        this.groupeSource.set('real');
        this.toast.error('Le backend n’a pas répondu — groupe vaccinal indisponible.', 'Groupe vaccinal');
      });
  }

  private updateStatut(id: string, statut: RendezVous['statut']): void {
    this.rendezVous.update((list) =>
      list.map((r) => (r.id === id ? { ...r, statut } : r))
    );
  }
}
