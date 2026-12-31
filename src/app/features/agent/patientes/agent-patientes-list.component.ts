import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { AgentService } from '../services/agent.service';
import { ToastService } from '../../../core/services/toast.service';
import { HttpErrorResponse } from '@angular/common/http';
import {
  PatienteSummary,
  PatienteResponse,
  ProfilAlphabetisation,
  StatutMaternite,
  CanalCommunication,
  CanalConsultation,
  LienDeParente,
} from '../models/agent.models';

interface RecentEntry {
  id: number;
  nom: string;
  prenom: string;
  age: number;
  village: string;
  tel: string;
  createdAt?: string;
}

/** Options du profil alphabétisation (backend enum ProfilAlphabetisation). */
const PROFIL_OPTIONS: { value: ProfilAlphabetisation; label: string }[] = [
  { value: 'LETTREE', label: 'Lettrée' },
  { value: 'ILLETTREE', label: 'Illétrée' },
];

const STATUT_MATERNITE_OPTIONS: { value: StatutMaternite; label: string }[] = [
  { value: 'ENCEINTE', label: 'Enceinte' },
  { value: 'ALLAITANTE', label: 'Allaitement' },
];

const CANAL_COMM_OPTIONS: { value: CanalCommunication; label: string }[] = [
  { value: 'SMS', label: 'SMS' },
  { value: 'APPEL', label: 'Appel' },
  { value: 'ESPACE_WEB', label: 'Espace web' },
];

const CANAL_CONSULTATION_OPTIONS: { value: CanalConsultation; label: string }[] = [
  { value: 'PRESENTIEL_CSPS', label: 'Présentiel CSPS' },
  { value: 'SUIVI_COMMUNAUTAIRE', label: 'Suivi communautaire' },
];

const LIEN_PARENTE_OPTIONS: { value: LienDeParente; label: string }[] = [
  { value: 'MARI', label: 'Mari' },
  { value: 'MERE', label: 'Mère' },
  { value: 'PERE', label: 'Père' },
  { value: 'SOEUR', label: 'Soeur' },
  { value: 'FRERE', label: 'Frère' },
  { value: 'AUTRE', label: 'Autre' },
];

/**
 * 05-02 — Dossiers patientes (maquette f-05-02).
 *
 * Toolbar (recherche + nouveau patiente) + chips + tableau.
 * La création passe par le backend réel (POST /api/v1/patientes) avec
 * accompagnant optionnel. Aucune donnée inventée : une patiente créée
 * est ajoutée au tableau en mode réel, étiquetée « Nouvelle ».
 */
@Component({
  selector: 'app-agent-patientes-list',
  standalone: true,
  imports: [RouterLink, StatusBadgeComponent, FormsModule],
  template: `
    <header class="ap-head">
      <div class="ap-head__left">
        <h2>Patientes &amp; dossiers</h2>
        <p class="ap-sub">Inscription, recherche et suivi des grossesses du CSPS.</p>
      </div>
      @if (loading()) {
        <app-status-badge tone="teal">Chargement…</app-status-badge>
      } @else if (loadError()) {
        <app-status-badge tone="amber">Backend indisponible</app-status-badge>
      } @else {
        <app-status-badge tone="emerald" [dot]="true">Réel · backend</app-status-badge>
      }
      <button class="sm-btn sm-btn-teal" type="button" [disabled]="modalOpen()" (click)="openModal()">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
        Nouvelle patiente
      </button>
    </header>

    <div class="ap-search">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4-4"/></svg>
      <input
        class="ap-search__input"
        type="search"
        [value]="query()"
        (input)="setQuery($any($event.target).value)"
        placeholder="Rechercher une patiente, un village…"
        aria-label="Rechercher une patiente"
      />
    </div>

    <div class="sm-chips ap-chips" role="group" aria-label="Filtrer les patientes">
      @for (chip of CHIPS; track chip) {
        <button
          class="sm-chip"
          [class.active]="filter() === chip"
          type="button"
          (click)="setFilter(chip)"
          [attr.aria-pressed]="filter() === chip"
        >{{ chip }}</button>
      }
    </div>

    <div class="ap-table-wrap sm-table-wrap">
      <table class="sm-table" aria-label="Liste des patientes suivies">
        <thead>
          <tr>
            <th>Patiente</th>
            <th>Grossesse</th>
            <th>Village</th>
            <th>Dernière visite</th>
            <th>Statut</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          @for (p of filtered(); track p.id) {
            <tr>
              <td>
                <div class="ap-cell-patient">
                  <span class="ap-cell-avatar" aria-hidden="true">{{ p.prenom.charAt(0) }}</span>
                  <div>
                    <b>{{ p.prenom }} {{ p.nom }}</b>
                    <span>{{ p.age }} ans · {{ p.tel }}</span>
                  </div>
                </div>
              </td>
              <td>
                @if (p.isNew) {
                  <span class="ap-new">—</span>
                } @else {
                  —
                }
              </td>
              <td>{{ p.village }}</td>
              <td>{{ lastVisit(p) }}</td>
              <td>
                @if (p.isNew) {
                  <app-status-badge tone="teal" [dot]="true">Nouvelle</app-status-badge>
                } @else if (p.statutMaternite === 'ENCEINTE') {
                  <app-status-badge tone="green" [dot]="true">Enceinte</app-status-badge>
                } @else if (p.statutMaternite === 'ALLAITANTE') {
                  <app-status-badge tone="blue" [dot]="true">Allaitement</app-status-badge>
                } @else {
                  <app-status-badge tone="teal">—</app-status-badge>
                }
              </td>
              <td>
                <a class="ap-link" [routerLink]="['/agent/patientes', p.id]" [attr.aria-label]="'Voir le dossier de ' + p.prenom + ' ' + p.nom">
                  Fiche →
                </a>
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>

    @if (loadError()) {
      <div class="ap-empty">
        <p>{{ loadError() }}</p>
        <button class="sm-btn sm-btn-ghost" type="button" (click)="ngOnInit()">Réessayer</button>
      </div>
    }

    @if (!loadError() && !filtered().length && !loading()) {
      <div class="ap-empty">
        <p>Aucune patiente ne correspond à vos critères.</p>
        <button class="sm-btn sm-btn-ghost" type="button" (click)="reset()">Réinitialiser</button>
      </div>
    }

    @if (modalOpen()) {
      <div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="new-patiente-title">
        <div class="modal-card">
          <header class="modal-head">
            <div>
              <h3 id="new-patiente-title">Nouvelle patiente</h3>
              <p>Inscription dans le CSPS — le backend crée la patiente (+ accompagnant) en base.</p>
            </div>
            <button class="modal-close" type="button" (click)="closeModal()" aria-label="Fermer">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
            </button>
          </header>

          <form class="modal-form" (submit)="submit(); $event.preventDefault()" novalidate>
            <div class="form-grid">
              <div class="field">
                <label class="sm-label" for="np-nom">Nom *</label>
                <input id="np-nom" class="sm-input" type="text" [(ngModel)]="form.nom" name="nom" required maxlength="100" placeholder="Ex : Sawadogo" />
                @if (errorFor('nom')) { <span class="field-error">{{ errorFor('nom') }}</span> }
              </div>
              <div class="field">
                <label class="sm-label" for="np-prenom">Prénom *</label>
                <input id="np-prenom" class="sm-input" type="text" [(ngModel)]="form.prenom" name="prenom" required maxlength="100" placeholder="Ex : Aïcha" />
                @if (errorFor('prenom')) { <span class="field-error">{{ errorFor('prenom') }}</span> }
              </div>
              <div class="field">
                <label class="sm-label" for="np-age">Âge *</label>
                <input id="np-age" class="sm-input" type="number" min="0" max="120" [(ngModel)]="form.age" name="age" required placeholder="28" />
                @if (errorFor('age')) { <span class="field-error">{{ errorFor('age') }}</span> }
              </div>
              <div class="field">
                <label class="sm-label" for="np-tel">Téléphone *</label>
                <input id="np-tel" class="sm-input" type="tel" [(ngModel)]="form.numeroTelephone" name="numeroTelephone" required maxlength="20" placeholder="+226 70 00 00 00" />
                @if (errorFor('numeroTelephone')) { <span class="field-error">{{ errorFor('numeroTelephone') }}</span> }
              </div>
              <div class="field">
                <label class="sm-label" for="np-village">Village *</label>
                <input id="np-village" class="sm-input" type="text" [(ngModel)]="form.village" name="village" required maxlength="150" placeholder="Ex : Pissy" />
                @if (errorFor('village')) { <span class="field-error">{{ errorFor('village') }}</span> }
              </div>
              <div class="field">
                <label class="sm-label" for="np-adresse">Adresse</label>
                <input id="np-adresse" class="sm-input" type="text" [(ngModel)]="form.adresse" name="adresse" maxlength="255" placeholder="Optionnel" />
              </div>
              <div class="field">
                <label class="sm-label" for="np-profil">Profil alphabétisation *</label>
                <select id="np-profil" class="sm-select" [(ngModel)]="form.profilAlphabetisation" name="profilAlphabetisation" required>
                  @for (o of PROFIL_OPTIONS; track o.value) { <option [value]="o.value">{{ o.label }}</option> }
                </select>
              </div>
              <div class="field">
                <label class="sm-label" for="np-statut">Statut maternité *</label>
                <select id="np-statut" class="sm-select" [(ngModel)]="form.statutMaternite" name="statutMaternite" required>
                  @for (o of STATUT_MATERNITE_OPTIONS; track o.value) { <option [value]="o.value">{{ o.label }}</option> }
                </select>
              </div>
              <div class="field">
                <label class="sm-label" for="np-canal-comm">Canal communication *</label>
                <select id="np-canal-comm" class="sm-select" [(ngModel)]="form.canalCommunicationPrefere" name="canalCommunicationPrefere" required>
                  @for (o of CANAL_COMM_OPTIONS; track o.value) { <option [value]="o.value">{{ o.label }}</option> }
                </select>
              </div>
              <div class="field">
                <label class="sm-label" for="np-canal-cons">Canal consultation *</label>
                <select id="np-canal-cons" class="sm-select" [(ngModel)]="form.canalConsultation" name="canalConsultation" required>
                  @for (o of CANAL_CONSULTATION_OPTIONS; track o.value) { <option [value]="o.value">{{ o.label }}</option> }
                </select>
              </div>
            </div>

            <label class="consent-row">
              <input type="checkbox" [(ngModel)]="form.consentement" name="consentement" required />
              <span>La patiente a donné son consentement (obligatoire)</span>
            </label>
            @if (errorFor('consentement')) { <span class="field-error">{{ errorFor('consentement') }}</span> }

            <section class="accompagnant-block" aria-label="Accompagnant (optionnel)">
              <label class="consent-row consent-row--muted">
                <input type="checkbox" [(ngModel)]="form.hasAccompagnant" name="hasAccompagnant" (change)="onToggleAccompagnant()" />
                <span>Renseigner un accompagnant</span>
              </label>
              @if (form.hasAccompagnant) {
                <div class="form-grid accompagnant-grid">
                  <div class="field">
                    <label class="sm-label" for="np-ac-nom">Nom accompagnant *</label>
                    <input id="np-ac-nom" class="sm-input" type="text" [(ngModel)]="form.accompagnant.nom" name="accompagnantNom" maxlength="100" placeholder="Ex : Traoré" />
                    @if (errorFor('accompagnantNom')) { <span class="field-error">{{ errorFor('accompagnantNom') }}</span> }
                  </div>
                  <div class="field">
                    <label class="sm-label" for="np-ac-prenom">Prénom accompagnant *</label>
                    <input id="np-ac-prenom" class="sm-input" type="text" [(ngModel)]="form.accompagnant.prenom" name="accompagnantPrenom" maxlength="100" placeholder="Ex : Awa" />
                    @if (errorFor('accompagnantPrenom')) { <span class="field-error">{{ errorFor('accompagnantPrenom') }}</span> }
                  </div>
                  <div class="field">
                    <label class="sm-label" for="np-ac-tel">Téléphone accompagnant *</label>
                    <input id="np-ac-tel" class="sm-input" type="tel" [(ngModel)]="form.accompagnant.numeroTelephone" name="accompagnantTel" maxlength="20" placeholder="+226 70 00 00 00" />
                    @if (errorFor('accompagnantTel')) { <span class="field-error">{{ errorFor('accompagnantTel') }}</span> }
                  </div>
                  <div class="field">
                    <label class="sm-label" for="np-ac-lien">Lien de parenté *</label>
                    <select id="np-ac-lien" class="sm-select" [(ngModel)]="form.accompagnant.lienDeParente" name="accompagnantLien">
                      @for (o of LIEN_PARENTE_OPTIONS; track o.value) { <option [value]="o.value">{{ o.label }}</option> }
                    </select>
                  </div>
                </div>
              }
            </section>

            @if (formError()) {
              <p class="form-error" role="alert">{{ formError() }}</p>
            }

            <footer class="modal-actions">
              <button class="sm-btn sm-btn-outline" type="button" (click)="closeModal()" [disabled]="submitting()">Annuler</button>
              <button class="sm-btn sm-btn-teal" type="submit" [disabled]="submitting()">
                @if (submitting()) {
                  <span class="sm-spinner" aria-hidden="true"></span> Création…
                } @else {
                  Créer la patiente
                }
              </button>
            </footer>
          </form>
        </div>
      </div>
    }
  `,
  styles: `
    .ap-head {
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

      .ap-sub {
        margin: 6px 0 0;
        color: var(--sm-muted);
        font-size: 14px;
      }
    }

    .ap-search {
      display: flex;
      align-items: center;
      gap: 10px;
      background: #FFFFFF;
      border: 1px solid var(--sm-border);
      border-radius: var(--sm-radius-md);
      padding: 12px 16px;
      box-shadow: var(--sm-shadow-card);

      svg { color: var(--sm-muted); }

      &__input {
        flex: 1;
        min-width: 0;
        border: 0;
        outline: none;
        background: transparent;
        font-size: 15px;
        color: var(--sm-ink);
        padding: 4px 0;

        &::placeholder { color: #94A3B8; }
      }
    }

    .ap-demo-note {
      margin: 12px 0 0;
      padding: 12px 16px;
      background: var(--sm-amber-bg);
      border: 1px solid #FDE68A;
      border-radius: var(--sm-radius-md);
      color: var(--sm-amber-text);
      font-size: 12.5px;
      font-weight: 600;
      line-height: 1.5;
    }

    .ap-chips {
      margin-top: 12px;
      flex-wrap: wrap;
    }

    .sm-table-wrap {
      margin-top: 16px;
      background: #FFFFFF;
      border-radius: var(--sm-radius-lg);
    }

    .ap-cell-patient {
      display: flex;
      align-items: center;
      gap: 12px;

      b { display: block; color: var(--sm-ink); font-size: 14px; }
      span:last-child { font-size: 12px; color: var(--sm-muted); }
    }

    .ap-cell-avatar {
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

    .ap-new { font-weight: 700; color: var(--sm-muted); }

    .ap-link {
      font-weight: 700;
      color: var(--sm-teal-dark);
      text-decoration: none;
      white-space: nowrap;

      &:hover { text-decoration: underline; }
    }

    .ap-empty {
      text-align: center;
      padding: 32px 24px;
      margin-top: 12px;
      background: #FFFFFF;
      border-radius: var(--sm-radius-md);
      border: 1px dashed var(--sm-border-strong);

      p { color: var(--sm-muted); margin: 0 0 12px; }
    }

    /* Modal Nouvelle patiente */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.45);
      display: grid;
      place-items: center;
      padding: 20px;
      z-index: 1000;
      animation: ap-fade 0.15s ease;
    }

    @keyframes ap-fade { from { opacity: 0; } to { opacity: 1; } }

    .modal-card {
      background: #FFFFFF;
      border-radius: var(--sm-radius-lg);
      box-shadow: 0 24px 60px rgba(15, 23, 42, 0.25);
      width: min(680px, 100%);
      max-height: calc(100vh - 40px);
      overflow-y: auto;
      display: flex;
      flex-direction: column;
    }

    .modal-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16px;
      padding: 20px 22px 14px;
      border-bottom: 1px solid var(--sm-border);

      h3 { margin: 0; font-size: 18px; font-weight: 800; color: var(--sm-ink); }
      p { margin: 4px 0 0; font-size: 12.5px; color: var(--sm-muted); line-height: 1.5; }
    }

    .modal-close {
      border: 0;
      background: transparent;
      color: var(--sm-muted);
      cursor: pointer;
      padding: 6px;
      border-radius: 8px;

      &:hover { background: var(--sm-teal-50); color: var(--sm-ink); }
    }

    .modal-form { padding: 16px 22px 22px; }

    .form-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
    }

    .field { display: flex; flex-direction: column; gap: 6px; min-width: 0; }

    .field-error { font-size: 11.5px; color: var(--sm-red-text); font-weight: 600; }

    .consent-row {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      margin-top: 14px;
      padding: 12px 14px;
      border-radius: var(--sm-radius-md);
      background: var(--sm-teal-50);
      border: 1px solid #99F6E4;
      cursor: pointer;

      input { margin-top: 2px; width: 18px; height: 18px; accent-color: var(--sm-teal-dark); }
      span { font-size: 13px; color: var(--sm-ink-soft); line-height: 1.45; }
    }

    .consent-row--muted { background: #F8FAFC; border-color: var(--sm-border); }

    .accompagnant-block {
      margin-top: 14px;
      padding-top: 14px;
      border-top: 1px dashed var(--sm-border);
    }

    .accompagnant-grid { margin-top: 12px; }

    .form-error {
      margin: 14px 0 0;
      padding: 10px 14px;
      background: var(--sm-red-bg);
      border: 1px solid #FECACA;
      border-radius: var(--sm-radius-md);
      color: var(--sm-red-text);
      font-size: 13px;
      font-weight: 600;
    }

    .modal-actions {
      display: flex;
      justify-content: flex-end;
      gap: 12px;
      margin-top: 18px;
      padding-top: 14px;
      border-top: 1px solid var(--sm-border);
    }

    @media (max-width: 640px) {
      .form-grid { grid-template-columns: 1fr; }
      .modal-backdrop { padding: 10px; }
      .modal-card { max-height: calc(100vh - 20px); }
    }
  `,
})
export class AgentPatientesListComponent implements OnInit {
  private readonly agentService = inject(AgentService);
  private readonly toast = inject(ToastService);

  protected readonly CHIPS = ['Toutes', 'Enceinte', 'Allaitement'];
  protected readonly PROFIL_OPTIONS = PROFIL_OPTIONS;
  protected readonly STATUT_MATERNITE_OPTIONS = STATUT_MATERNITE_OPTIONS;
  protected readonly CANAL_COMM_OPTIONS = CANAL_COMM_OPTIONS;
  protected readonly CANAL_CONSULTATION_OPTIONS = CANAL_CONSULTATION_OPTIONS;
  protected readonly LIEN_PARENTE_OPTIONS = LIEN_PARENTE_OPTIONS;

  protected readonly patientes = signal<PatienteSummary[]>([]);
  protected readonly query = signal('');
  protected readonly filter = signal<string>('Toutes');
  protected readonly loading = signal(false);
  protected readonly loadError = signal<string | null>(null);

  /* ---- Modal Nouvelle patiente ---- */
  protected readonly modalOpen = signal(false);
  protected readonly submitting = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly fieldErrors = signal<Record<string, string>>({});

  protected form = this.emptyForm();

  private emptyForm() {
    return {
      nom: '',
      prenom: '',
      age: null as number | null,
      village: '',
      adresse: '',
      numeroTelephone: '',
      profilAlphabetisation: 'LETTREE' as ProfilAlphabetisation,
      statutMaternite: 'ENCEINTE' as StatutMaternite,
      canalCommunicationPrefere: 'SMS' as CanalCommunication,
      canalConsultation: 'PRESENTIEL_CSPS' as CanalConsultation,
      consentement: false,
      hasAccompagnant: false,
      accompagnant: {
        nom: '',
        prenom: '',
        numeroTelephone: '',
        lienDeParente: 'MARI' as LienDeParente,
      },
    };
  }

  protected readonly filtered = () => {
    const q = this.query().trim().toLowerCase();
    const f = this.filter();
    return this.patientes().filter((p) => {
      const matchQuery =
        !q ||
        `${p.prenom} ${p.nom}`.toLowerCase().includes(q) ||
        p.village.toLowerCase().includes(q) ||
        p.tel.toLowerCase().includes(q);
      const matchFilter =
        f === 'Toutes' ||
        (f === 'Enceinte' && p.statutMaternite === 'ENCEINTE') ||
        (f === 'Allaitement' && p.statutMaternite === 'ALLAITANTE');
      return matchQuery && matchFilter;
    });
  };

  ngOnInit(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.agentService.listPatientes().subscribe({
      next: (list) => {
        this.patientes.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.patientes.set([]);
        this.loading.set(false);
        this.loadError.set(
          'Impossible de charger les patientes — vérifiez que le backend est démarré et que vous avez bien accès au CSPS.'
        );
      },
    });
  }

  /** Formatage de la date de dernière consultation — aucune fabrication. */
  protected lastVisit(p: PatienteSummary): string {
    if (!p.derniereConsultationDate) return '—';
    const d = new Date(p.derniereConsultationDate);
    if (isNaN(d.getTime())) return p.derniereConsultationDate;
    return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  protected setQuery(v: string): void { this.query.set(v); }
  protected setFilter(v: string): void { this.filter.set(v); }
  protected reset(): void { this.query.set(''); this.filter.set('Toutes'); }

  protected openModal(): void {
    this.form = this.emptyForm();
    this.formError.set(null);
    this.fieldErrors.set({});
    this.modalOpen.set(true);
  }

  protected closeModal(): void {
    if (this.submitting()) return;
    this.modalOpen.set(false);
  }

  protected onToggleAccompagnant(): void {
    // La validation de l'accompagnant se fait au submit si activé.
  }

  protected errorFor(key: string): string | null {
    return this.fieldErrors()[key] ?? null;
  }

  protected submit(): void {
    if (this.submitting()) return;
    const errs: Record<string, string> = {};
    const f = this.form;

    if (!f.nom.trim()) errs['nom'] = 'Le nom est obligatoire';
    if (!f.prenom.trim()) errs['prenom'] = 'Le prénom est obligatoire';
    if (f.age === null || f.age === undefined || isNaN(Number(f.age)) || Number(f.age) < 0 || Number(f.age) > 120) {
      errs['age'] = 'Âge entre 0 et 120 ans';
    }
    if (!f.village.trim()) errs['village'] = 'Le village est obligatoire';
    if (!f.numeroTelephone.trim()) errs['numeroTelephone'] = 'Le téléphone est obligatoire';
    if (!f.consentement) errs['consentement'] = 'Le consentement de la patiente est obligatoire';
    if (f.hasAccompagnant) {
      if (!f.accompagnant.nom.trim()) errs['accompagnantNom'] = 'Le nom de l’accompagnant est obligatoire';
      if (!f.accompagnant.prenom.trim()) errs['accompagnantPrenom'] = 'Le prénom de l’accompagnant est obligatoire';
      if (!f.accompagnant.numeroTelephone.trim()) errs['accompagnantTel'] = 'Le téléphone de l’accompagnant est obligatoire';
    }

    this.fieldErrors.set(errs);
    if (Object.keys(errs).length) {
      this.formError.set('Veuillez corriger les champs en rouge avant de créer la patiente.');
      return;
    }

    this.submitting.set(true);
    this.formError.set(null);

    const payload = {
      nom: f.nom.trim(),
      prenom: f.prenom.trim(),
      age: Number(f.age),
      village: f.village.trim(),
      adresse: f.adresse?.trim() || null,
      profilAlphabetisation: f.profilAlphabetisation,
      statutMaternite: f.statutMaternite,
      canalCommunicationPrefere: f.canalCommunicationPrefere,
      canalConsultation: f.canalConsultation,
      numeroTelephone: f.numeroTelephone.trim(),
      consentement: true as const,
      accompagnant: f.hasAccompagnant
        ? {
            nom: f.accompagnant.nom.trim(),
            prenom: f.accompagnant.prenom.trim(),
            numeroTelephone: f.accompagnant.numeroTelephone.trim(),
            lienDeParente: f.accompagnant.lienDeParente,
          }
        : undefined,
    };

    this.agentService.createPatiente(payload).subscribe({
      next: (created: PatienteResponse) => {
        this.submitting.set(false);
        this.modalOpen.set(false);
        this.patientes.update((list) => [
          this.toSummary(created),
          ...list,
        ]);
        this.registerRecent(created);
        this.toast.success(
          `${created.prenom} ${created.nom} enregistrée dans le CSPS.`,
          'Patiente créée'
        );
      },
      error: (err: HttpErrorResponse) => {
        this.submitting.set(false);
        const apiMsg = this.extractErrorMessage(err);
        this.formError.set(apiMsg);
        this.toast.error(apiMsg, 'Création impossible');
      },
    });
  }

  private extractErrorMessage(err: HttpErrorResponse): string {
    const body = err.error as { message?: string; fieldErrors?: Record<string, string> } | undefined;
    if (body?.fieldErrors && Object.keys(body.fieldErrors).length) {
      const first = Object.entries(body.fieldErrors)[0];
      return `${first[0]} : ${first[1]}`;
    }
    if (body?.message) return body.message;
    if (err.status === 0) return 'Backend indisponible — vérifiez que le serveur est lancé. Aucune patiente créée.';
    return `Le backend a refusé la création (${err.status}). Aucune patiente créée.`;
  }

  /** Enregistrement local de la fiche créée (backend sans GET patiente). */
  private registerRecent(created: PatienteResponse): void {
    try {
      const KEY = 'safemama_recent_patientes';
      const raw = localStorage.getItem(KEY);
      const map = raw ? (JSON.parse(raw) as Record<string, RecentEntry>) : {};
      map[String(created.id)] = {
        id: created.id,
        nom: created.nom,
        prenom: created.prenom,
        age: created.age,
        village: created.village,
        tel: created.numeroTelephone,
      };
      localStorage.setItem(KEY, JSON.stringify(map));
    } catch { /* ignore */ }
  }

  private toSummary(created: PatienteResponse): PatienteSummary {
    return {
      id: created.id,
      isNew: true,
      prenom: created.prenom,
      nom: created.nom,
      age: created.age,
      village: created.village,
      tel: created.numeroTelephone,
      cspsNom: created.nomCsps ?? '',
      statutMaternite: created.statutMaternite ?? null,
      derniereConsultationDate: null,
      nombreConsultations: 0,
      demo: false,
    };
  }
}
