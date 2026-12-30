import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { catchError, of } from 'rxjs';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { ToastService } from '../../../core/services/toast.service';
import { AgentService } from '../services/agent.service';
import {
  PatienteDetail,
  RapportDossierSuiviResponse,
  EcheanceSuiviResponse,
  VaccinationResponse,
  NourrissonRapportResponse,
  TypeDateReference,
  TypeConsultation,
  SexeNourrisson,
  DossierSuiviDTO,
} from '../models/agent.models';
import {
  formatIsoDate,
  todayIso,
  TIPO_REFERENCE_LABELS,
  STATUT_ECHEANCE_LABELS,
  CATEGORIE_ECHEANCE_LABELS,
  SEXE_LABELS,
  TYPE_CONSULTATION_LABELS,
} from '../utils/format.util';

type TabId = 'dossier' | 'consultations' | 'calendrier' | 'vaccinations' | 'nourrissons' | 'accompagnants' | 'exports';
type Mode = 'loading' | 'real' | 'recent' | 'missing';

const RECENT_PATIENTES_KEY = 'safemama_recent_patientes';

interface RecentEntry {
  id: number;
  nom: string;
  prenom: string;
  age: number;
  village: string;
  tel: string;
  createdAt?: string;
}

/**
 * 05-03 — Fiche détaillée patiente (maquette f-05-03).
 *
 * Les 7 onglets sont branchés au backend réel autant que possible :
 *  - Dossier  → rapport consolidé /api/v1/patientes/:id/dossier-suivi/rapport
 *  - Consultations → GET/POST /api/v1/suivi/dossiers/:id/consultations
 *  - Calendrier CPN → POST .../calendrier-cpn/generer|supplementaires
 *  - Vaccinations → GET /api/v1/suivi/echeances/dossiers/:id/vaccinations
 *                     POST .../echeances/:echeanceId/vaccination
 *  - Nourrissons → POST /api/v1/patientes/:id/nourrissons (+ vaccinations PEV)
 *  - Accompagnants → backend ne fournit aucun endpoint GET accompagnant (info à l'inscription)
 *  - Exports → GET .../export/pdf|excel (téléchargement réel)
 *
 * Les actions non réalistes (patiente d'exemple, ou rapport introuvable) sont
 * marquées « Données d'exemple » et désactivées — rien n'est inventé.
 */
@Component({
  selector: 'app-agent-patiente-detail',
  standalone: true,
  imports: [RouterLink, StatusBadgeComponent, FormsModule],
  template: `
    <header class="pd-head">
      <a routerLink="/agent/patientes" class="pd-back" aria-label="Retour aux dossiers">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
        Dossiers
      </a>
      <div class="pd-title">
        <div class="pd-title-row">
          <h2>{{ patienteNom() }}</h2>
          @if (mode() === 'real') {
            <app-status-badge tone="emerald" [dot]="true">Réel · backend</app-status-badge>
          } @else if (mode() === 'recent') {
            <app-status-badge tone="teal" [dot]="true">Réel · dossier à créer</app-status-badge>
          } @else if (mode() === 'missing') {
            <app-status-badge tone="amber" [dot]="true">Introuvable</app-status-badge>
          }
        </div>
        <p>{{ subtitle() }}</p>
        @if (recentTel()) {
          <span class="pd-tel">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>
            {{ recentTel() }}
          </span>
        }
      </div>
    </header>

    @if (mode() !== 'loading') {
      <nav class="pd-tabs" role="tablist" aria-label="Sections du dossier">
        @for (t of TABS; track t.id) {
          <button
            class="pd-tab"
            [class.pd-tab--active]="tab() === t.id"
            role="tab"
            [attr.aria-selected]="tab() === t.id"
            type="button"
            (click)="setTab(t.id)"
          >{{ t.label }}</button>
        }
      </nav>

      <!-- ===================== TAB: Dossier ===================== -->
      @if (tab() === 'dossier') {
        <section class="pd-kpis" aria-label="Résumé grossesse">
          <article class="sm-card pd-kpi">
            <span class="pd-kpi__label">Grossesse</span>
            <b class="pd-kpi__value">{{ semainesLabel() }}</b>
            <span class="pd-kpi__hint">{{ typeGrossesseLabel() }}</span>
          </article>
          <article class="sm-card pd-kpi">
            <span class="pd-kpi__label">Échéance</span>
            <b class="pd-kpi__value pd-kpi__value--date">{{ libelleDateEcheance() }}</b>
            <span class="pd-kpi__hint">date prévue d'accouchement</span>
          </article>
          <article class="sm-card pd-kpi">
            <span class="pd-kpi__label">Consultations</span>
            <b class="pd-kpi__value">{{ consultations().length }}</b>
            <span class="pd-kpi__hint">visites CPN</span>
          </article>
        </section>

        <article class="sm-card pd-info">
          <h3 class="pd-section-h">Dossier de suivi</h3>
          @if (dossier(); as d) {
            <dl class="pd-dl">
              <div><dt>Date de création</dt><dd>{{ formatIsoDate(d.dateCreation) ?? '—' }}</dd></div>
              <div><dt>Type de référence</dt><dd>{{ referenceLabel(d.typeDateReference) }}</dd></div>
              <div><dt>Date de référence</dt><dd>{{ formatIsoDate(d.dateReference) ?? '—' }}</dd></div>
              <div><dt>Dernières règles</dt><dd>{{ formatIsoDate(d.dateDernieresRegles) ?? '—' }}</dd></div>
              <div><dt>Échéance accouchement</dt><dd>{{ formatIsoDate(d.datePrevueAccouchement) ?? '—' }}</dd></div>
            </dl>
          } @else {
            <div class="pd-create-dossier">
              <p>Aucun dossier de suivi trouvé pour cette patiente.</p>
              @if (recentRegistered() || mode() === 'loading' || mode() === 'recent') {
                <form class="pd-create-dossier__form" (submit)="createDossier(); $event.preventDefault()">
                  <select class="sm-select" [(ngModel)]="dossierTypeReference" name="dossierTypeReference" aria-label="Type de date de référence">
                    @for (o of REFERENCE_OPTIONS; track o.value) {
                      <option [value]="o.value">{{ o.label }}</option>
                    }
                  </select>
                  <input class="sm-input" type="date" [(ngModel)]="dossierDateReference" name="dossierDateReference" required aria-label="Date de référence" />
                  <button class="sm-btn sm-btn-teal" type="submit" [disabled]="submittingDossier()">
                    @if (submittingDossier()) { <span class="sm-spinner" aria-hidden="true"></span> Création… } @else { Créer le dossier }
                  </button>
                </form>
              } @else {
                <p class="pd-demo-note">Aucun dossier réel pour cette patiente — contactez votre agent de santé.</p>
              }
            </div>
          }
        </article>
      }

      <!-- ===================== TAB: Consultations ===================== -->
      @if (tab() === 'consultations') {
        <article class="sm-card pd-list">
          <header class="pd-list__head">
            <h3>Consultations ({{ consultations().length }})</h3>
            <button class="sm-btn sm-btn-teal pd-list__btn" type="button" (click)="toggleRecordConsultation()" [disabled]="!dossier()">
              + Enregistrer une consultation
            </button>
          </header>

          @if (showRecordConsultation()) {
            <form class="pd-form-inline" (submit)="recordConsultation(); $event.preventDefault()">
              <input class="sm-input" type="date" [(ngModel)]="recordConsult.dateConsultation" name="recordDate" required />
              <select class="sm-select" [(ngModel)]="recordConsult.typeConsultation" name="recordType">
                @for (o of TYPE_CONSULTATION_CHOICES; track o.value) {
                  <option [value]="o.value">{{ o.label }}</option>
                }
              </select>
              <input class="sm-input" type="text" [(ngModel)]="recordConsult.observations" name="recordObs" placeholder="Observations (optionnel)" maxlength="2000" />
              <button class="sm-btn sm-btn-teal" type="submit" [disabled]="savingConsultation()">
                @if (savingConsultation()) { <span class="sm-spinner" aria-hidden="true"></span> Enregistrement… } @else { Enregistrer }
              </button>
              <button class="sm-btn sm-btn-outline" type="button" (click)="toggleRecordConsultation()">Annuler</button>
            </form>
          }

          @if (consultations().length) {
            @for (c of consultations(); track c.id) {
              <div class="pd-list__row">
                <div class="pd-list__date">
                  <b>{{ formatIsoDate(c.dateConsultation) ?? c.dateConsultation }}</b>
                  <span>{{ typeConsultationLabel(c.typeConsultation) }}</span>
                </div>
                <div class="pd-list__note">{{ c.observations || '—' }}</div>
                <app-status-badge tone="teal">{{ typeConsultationLabel(c.typeConsultation) }}</app-status-badge>
              </div>
            }
          } @else {
            <p class="pd-empty-note">Aucune consultation enregistrée.</p>
          }
        </article>
      }

      <!-- ===================== TAB: Calendrier CPN ===================== -->
      @if (tab() === 'calendrier') {
        <article class="sm-card pd-list">
          <header class="pd-list__head">
            <h3>Calendrier CPN ({{ echeances().length }})</h3>
            <div class="pd-list__actions">
              <button class="sm-btn sm-btn-teal pd-list__btn" type="button" (click)="genererCalendrier()" [disabled]="!dossier()">
                Générer le calendrier CPN
              </button>
              <button class="sm-btn sm-btn-outline pd-list__btn" type="button" (click)="toggleAddCpn()" [disabled]="!dossier()">
                + CPN supplémentaire
              </button>
            </div>
          </header>

          @if (showAddCpn()) {
            <form class="pd-form-inline" (submit)="addCpnSupplementaire(); $event.preventDefault()">
              <select class="sm-select" [(ngModel)]="addCpn.code" name="addCpnCode">
                @for (code of CPN_SUPPLEMENTAIRE_CODES; track code) {
                  <option [value]="code">{{ code }}</option>
                }
              </select>
              <input class="sm-input" type="date" [(ngModel)]="addCpn.datePrevue" name="addCpnDate" required />
              <button class="sm-btn sm-btn-teal" type="submit" [disabled]="savingCpn()">
                @if (savingCpn()) { Enregistrement… } @else { Ajouter }
              </button>
              <button class="sm-btn sm-btn-outline" type="button" (click)="toggleAddCpn()">Annuler</button>
            </form>
          }

          @if (echeances().length) {
            @for (e of echeances(); track e.id) {
              <div class="pd-list__row">
                <div class="pd-list__date">
                  <b>{{ e.code }}</b>
                  <span>{{ categoryLabel(e.categorie) }}</span>
                </div>
                <div class="pd-list__note">
                  {{ formatIsoDate(e.dateDebut) ?? '—' }} → {{ formatIsoDate(e.dateFin) ?? '—' }}
                  @if (e.dateRealisation) { · faite le {{ formatIsoDate(e.dateRealisation) }} }
                </div>
                <app-status-badge [tone]="statutEcheanceTone(e.statut)" [dot]="true">{{ echeanceStatutLabel(e.statut) }}</app-status-badge>
              </div>
            }
          } @else {
            <p class="pd-empty-note">
              Aucun échéance calendrier.
              @if (dossier()) { « Générer le calendrier CPN » crée les CPN1–CPN4. }
            </p>
          }
        </article>
      }

      <!-- ===================== TAB: Vaccinations ===================== -->
      @if (tab() === 'vaccinations') {
        <article class="sm-card pd-list">
          <header class="pd-list__head">
            <h3>Vaccinations VAT ({{ vaccinations().length }})</h3>
            <button class="sm-btn sm-btn-teal pd-list__btn" type="button" (click)="toggleRecordVaccination()" [disabled]="!dossier() || echeancesVat().length === 0">
              + Enregistrer une vaccination
            </button>
          </header>

          @if (showRecordVaccination() && echeancesVat().length === 0) {
            <p class="pd-empty-note">Aucune échéance VAT — utilisez le calendrier CPN ou créez une échéance vaccination via le backend.</p>
          }

          @if (showRecordVaccination()) {
            <form class="pd-form-inline pd-form-inline--vaccin" (submit)="recordVaccination(); $event.preventDefault()">
              <select class="sm-select" [(ngModel)]="recordVaccin.echeanceId" name="recVaccinEcheance" required>
                <option [ngValue]="null" disabled>Choisir une échéance VAT…</option>
                @for (e of echeancesVat(); track e.id) {
                  <option [ngValue]="e.id">{{ e.code }} · {{ formatIsoDate(e.dateDebut) ?? '—' }}</option>
                }
              </select>
              <input class="sm-input" type="date" [(ngModel)]="recordVaccin.dateAdministration" name="recVaccinDate" required />
              <input class="sm-input" type="text" [(ngModel)]="recordVaccin.numeroLot" name="recVaccinLot" placeholder="Numéro de lot" maxlength="100" />
              <input class="sm-input" type="text" [(ngModel)]="recordVaccin.observations" name="recVaccinObs" placeholder="Observations" maxlength="2000" />
              <button class="sm-btn sm-btn-teal" type="submit" [disabled]="savingVaccination()">
                @if (savingVaccination()) { Enregistrement… } @else { Enregistrer }
              </button>
              <button class="sm-btn sm-btn-outline" type="button" (click)="toggleRecordVaccination()">Annuler</button>
            </form>
          }

          @if (vaccinations().length) {
            @for (v of vaccinations(); track v.id) {
              <div class="pd-list__row">
                <div class="pd-list__date">
                  <b>{{ v.codeEcheance }}</b>
                  <span>{{ formatIsoDate(v.dateAdministration) ?? v.dateAdministration }}</span>
                </div>
                <div class="pd-list__note">
                  @if (v.numeroLot) { Lot {{ v.numeroLot }} · }{{ v.observations || '—' }}
                  <span class="pd-muted">{{ professionnelLabel(v) }}</span>
                </div>
                <app-status-badge tone="teal">VAT</app-status-badge>
              </div>
            }
          } @else {
            <p class="pd-empty-note">Aucune vaccination enregistrée pour ce dossier.</p>
          }
        </article>
      }

      <!-- ===================== TAB: Nourrissons ===================== -->
      @if (tab() === 'nourrissons') {
        <article class="sm-card pd-list">
          <header class="pd-list__head">
            <h3>Nourrissons ({{ nourrissons().length }})</h3>
            <button class="sm-btn sm-btn-teal pd-list__btn" type="button" (click)="toggleRecordNourrisson()" [disabled]="!canCreateNourrisson()">
              + Ajouter un nourrisson
            </button>
          </header>

          @if (showRecordNourrisson()) {
            <form class="pd-form-inline pd-form-inline--nourrisson" (submit)="submitNourrisson(); $event.preventDefault()">
              <input class="sm-input" type="text" [(ngModel)]="recordNourrisson.nom" name="recNom" required maxlength="100" placeholder="Nom" />
              <select class="sm-select" [(ngModel)]="recordNourrisson.sexe" name="recSexe">
                <option value="FEMININ">Féminin</option>
                <option value="MASCULIN">Masculin</option>
              </select>
              <input class="sm-input" type="number" step="0.01" min="0.01" [(ngModel)]="recordNourrisson.poids" name="recPoids" placeholder="Poids (kg)" />
              <input class="sm-input" type="date" [(ngModel)]="recordNourrisson.dateNaissance" name="recNaissance" required />
              <button class="sm-btn sm-btn-teal" type="submit" [disabled]="savingNourrisson()">
                @if (savingNourrisson()) { Enregistrement… } @else { Enregistrer }
              </button>
              <button class="sm-btn sm-btn-outline" type="button" (click)="toggleRecordNourrisson()">Annuler</button>
            </form>
          }

          @if (nourrissons().length) {
            @for (n of nourrissons(); track n.nourrisson.id) {
              <div class="pd-nourrisson">
                <div class="pd-nourrisson__head">
                  <div class="pd-list__date">
                    <b>{{ n.nourrisson.nom }}</b>
                    <span>{{ sexeLabel(n.nourrisson.sexe) }} · {{ n.nourrisson.poids ? (n.nourrisson.poids + ' kg') : '—' }} · né(e) le {{ formatIsoDate(n.nourrisson.dateNaissance) ?? '—' }}</span>
                  </div>
                  <app-status-badge tone="blue">PEV ({{ n.calendrierPev.length }} échéances)</app-status-badge>
                </div>
                @if (n.calendrierPev.length) {
                  <ul class="pd-pev-list">
                    @for (e of n.calendrierPev; track e.id) {
                      <li>
                        <span class="pd-pev-code">{{ e.code }}</span>
                        <span class="pd-pev-dates">{{ formatIsoDate(e.dateDebut) ?? '—' }}</span>
                        <app-status-badge [tone]="statutEcheanceTone(e.statut)">{{ echeanceStatutLabel(e.statut) }}</app-status-badge>
                      </li>
                    }
                  </ul>
                }
              </div>
            }
          } @else {
            <p class="pd-empty-note">Aucun nourrisson enregistré pour cette patiente.</p>
          }
        </article>
      }

      <!-- ===================== TAB: Accompagnants ===================== -->
      @if (tab() === 'accompagnants') {
        <article class="sm-card pd-honest">
          <h3 class="pd-section-h">Accompagnants</h3>
          <div class="pd-honest__body">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>
            <div>
              <b>L’accompagnant est saisi à l’inscription de la patiente (05-02).</b>
              <p>Le backend safemama-api n’expose pas d’endpoint de consultation des accompagnants (aucune route GET). Aucune donnée fictive n’est affichée : pour voir l’accompagnant d’une patiente, utilisez le fiche patiente au moment de son inscription.</p>
            </div>
          </div>
        </article>
      }

      <!-- ===================== TAB: Exports ===================== -->
      @if (tab() === 'exports') {
        <article class="sm-card pd-exports">
          <h3 class="pd-section-h">Exports du dossier</h3>
          <p class="pd-exports__sub">Téléchargement réel généré par le backend — le PDF et l’Excel reflètent le dossier de suivi réel.</p>
          <div class="pd-exports__grid">
            <button class="sm-card pd-export-card" type="button" (click)="exportPdf()" [disabled]="!modeReal()">
              <span class="pd-export-card__icon pd-export-card__icon--pdf" aria-hidden="true">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>
              </span>
              <span class="pd-export-card__body">
                <b>Exporter en PDF</b>
                <small>Rapport complet du dossier de suivi</small>
              </span>
              <span class="pd-export-card__go" aria-hidden="true">↓</span>
            </button>

            <button class="sm-card pd-export-card" type="button" (click)="exportExcel()" [disabled]="!modeReal()">
              <span class="pd-export-card__icon pd-export-card__icon--xlsx" aria-hidden="true">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>
              </span>
              <span class="pd-export-card__body">
                <b>Exporter en Excel (XLSX)</b>
                <small>Rapport complet du dossier de suivi</small>
              </span>
              <span class="pd-export-card__go" aria-hidden="true">↓</span>
            </button>
          </div>
          @if (!modeReal()) {
            <p class="pd-demo-note">Ce dossier n’a pas encore de rapport consolidé — les exports nécessitent un dossier enregistré côté backend.</p>
          }
        </article>
      }
    } @else {
      <div class="pd-loading">
        <span class="sm-spinner" aria-hidden="true"></span>
        <p>Chargement du dossier patiente…</p>
      </div>
    }
  `,
  styles: `
    .pd-head {
      display: flex;
      align-items: center;
      gap: 16px;
      flex-wrap: wrap;
      margin-bottom: 16px;
    }

    .pd-back {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 8px 14px;
      border-radius: 999px;
      background: #FFFFFF;
      border: 1px solid var(--sm-border);
      color: var(--sm-ink-soft);
      font-weight: 700;
      font-size: 13px;
      text-decoration: none;

      &:hover { background: var(--sm-teal-50); color: var(--sm-teal-dark); }
    }

    .pd-title {
      flex: 1;
      min-width: 0;

      h2 {
        margin: 0;
        font-size: clamp(20px, 2vw, 26px);
        font-weight: 800;
        color: var(--sm-ink);
        letter-spacing: -0.01em;
      }

      .pd-title-row { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }

      p { margin: 4px 0 6px; color: var(--sm-muted); font-size: 14px; }

      .pd-tel {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        color: var(--sm-teal-dark);
        font-weight: 700;
        font-size: 13px;
      }
    }

    .pd-tabs {
      display: flex;
      gap: 8px;
      overflow-x: auto;
      padding-bottom: 8px;
      margin-bottom: 16px;
      scrollbar-width: thin;
    }

    .pd-tab {
      border: 1px solid var(--sm-border);
      background: #FFFFFF;
      color: var(--sm-ink-soft);
      font-weight: 700;
      font-size: 13px;
      padding: 9px 16px;
      border-radius: 999px;
      cursor: pointer;
      white-space: nowrap;
      transition: all 0.15s ease;

      &:hover { background: var(--sm-teal-50); color: var(--sm-teal-dark); }

      &--active {
        background: var(--sm-teal-dark);
        border-color: var(--sm-teal-dark);
        color: #FFFFFF;
      }
    }

    .pd-kpis {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 14px;
      margin-bottom: 16px;
    }

    .pd-kpi {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 16px 18px;

      &__label { font-size: 12px; font-weight: 700; color: var(--sm-muted); text-transform: uppercase; letter-spacing: 0.04em; }
      &__value { font-size: 28px; font-weight: 800; color: var(--sm-ink); line-height: 1; }
      &__value--date { font-size: 17px; font-weight: 700; line-height: 1.35; }
      &__hint { font-size: 12px; color: var(--sm-muted); }
      small { font-size: 14px; color: var(--sm-muted); font-weight: 600; }
    }

    .pd-info { padding: 18px 20px; }

    .pd-section-h {
      margin: 0 0 14px;
      font-size: 16px;
      font-weight: 800;
      color: var(--sm-ink);
      border-bottom: 1px solid var(--sm-border);
      padding-bottom: 10px;
    }

    .pd-dl {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 12px 20px;
      margin: 0;

      div { display: flex; flex-direction: column; gap: 3px; }
      dt { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--sm-muted); }
      dd { margin: 0; font-size: 14px; font-weight: 700; color: var(--sm-ink); }
    }

    .pd-create-dossier {
      display: flex;
      flex-direction: column;
      gap: 14px;

      p { margin: 0; color: var(--sm-muted); font-size: 14px; }

      &__form {
        display: flex;
        gap: 12px;
        flex-wrap: wrap;
        align-items: flex-end;
      }
    }

    .pd-list { padding: 0; overflow: hidden; }

    .pd-list__head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      padding: 16px 18px;
      border-bottom: 1px solid var(--sm-border);

      h3 { margin: 0; font-size: 16px; font-weight: 800; color: var(--sm-ink); }

      &__actions { display: flex; gap: 8px; flex-wrap: wrap; }
      &__btn { min-height: 38px; padding: 8px 14px; font-size: 12.5px; white-space: nowrap; }
    }

    .pd-list__row {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 14px 18px;
      border-bottom: 1px dashed var(--sm-border);

      &:last-child { border-bottom: 0; }

      .pd-list__date {
        min-width: 130px;
        b { display: block; font-size: 14px; color: var(--sm-ink); }
        span { display: block; font-size: 12px; color: var(--sm-muted); margin-top: 2px; }
      }

      .pd-list__note {
        flex: 1;
        font-size: 13px;
        color: var(--sm-ink-soft);
        line-height: 1.45;
      }
    }

    .pd-empty-note { color: var(--sm-muted); margin: 0; padding: 24px 18px; font-size: 13px; text-align: center; }

    .pd-muted { color: var(--sm-muted); }

    .pd-form-inline {
      display: flex;
      gap: 10px;
      align-items: flex-end;
      flex-wrap: wrap;
      padding: 12px 18px;
      background: var(--sm-teal-50);
      border-bottom: 1px solid var(--sm-border);

      .sm-input, .sm-select { min-width: 150px; flex: 1; }
      .sm-btn { white-space: nowrap; }
    }

    .pd-form-inline--vaccin { background: #FFFBF5; border-bottom-color: #FDE68A; }
    .pd-form-inline--nourrisson { background: #F0FDF4; border-bottom-color: #BBF7D0; }

    .pd-nourrisson {
      padding: 14px 18px;
      border-bottom: 1px dashed var(--sm-border);

      &:last-child { border-bottom: 0; }

      &__head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
      }
    }

    .pd-pev-list {
      list-style: none;
      padding: 8px 0 0;
      margin: 10px 0 0;
      display: flex;
      flex-direction: column;
      gap: 6px;

      li {
        display: flex;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
        font-size: 13px;
        color: var(--sm-ink-soft);

        .pd-pev-code { font-weight: 800; color: var(--sm-ink); min-width: 110px; }
        .pd-pev-dates { flex: 1; color: var(--sm-muted); }
      }
    }

    .pd-honest { padding: 24px; }

    .pd-honest__body {
      display: flex;
      gap: 18px;
      align-items: flex-start;

      svg { color: var(--sm-muted); flex-shrink: 0; margin-top: 2px; }
      b { font-size: 15px; color: var(--sm-ink); }
      p { margin: 8px 0 0; font-size: 13px; color: var(--sm-muted); line-height: 1.55; }
    }

    .pd-exports { padding: 22px; }

    .pd-exports__sub { color: var(--sm-muted); font-size: 13px; margin: 0 0 16px; }

    .pd-exports__grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 14px;
    }

    .pd-export-card {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 18px;
      text-align: left;
      cursor: pointer;
      transition: transform 0.12s ease, box-shadow 0.12s ease;
      border: 1px solid var(--sm-border);
      border-radius: var(--sm-radius-lg);
      background: #FFFFFF;
      box-shadow: var(--sm-shadow-card);

      &:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 12px 32px rgba(15, 23, 42, 0.14); }
      &:disabled { opacity: 0.55; cursor: not-allowed; }

      &__icon {
        width: 56px;
        height: 56px;
        border-radius: 14px;
        display: grid;
        place-items: center;
        flex-shrink: 0;
      }

      &__icon--pdf { background: #FEE2E2; color: #B91C1C; }
      &__icon--xlsx { background: #DCFCE7; color: #15803D; }

      &__body { flex: 1; min-width: 0; }
      &__body b { display: block; font-size: 15px; color: var(--sm-ink); }
      &__body small { display: block; font-size: 12px; color: var(--sm-muted); margin-top: 3px; }

      &__go { font-size: 22px; color: var(--sm-muted); }
    }

    .pd-demo-note {
      margin-top: 14px;
      padding: 10px 14px;
      background: var(--sm-amber-bg);
      border: 1px solid #FDE68A;
      border-radius: var(--sm-radius-md);
      color: var(--sm-amber-text);
      font-size: 12.5px;
      font-weight: 600;
    }

    .pd-loading {
      text-align: center;
      padding: 40px 24px;
      p { color: var(--sm-muted); }
    }

    @media (max-width: 760px) {
      .pd-kpis { grid-template-columns: 1fr 1fr; }
      .pd-head { flex-direction: column; align-items: flex-start; }
    }
  `,
})
export class AgentPatienteDetailComponent implements OnInit {
  private readonly agentService = inject(AgentService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);

  private readonly patienteId: number = Number(this.route.snapshot.paramMap.get('id') ?? '0');

  protected readonly TABS: { id: TabId; label: string }[] = [
    { id: 'dossier', label: 'Dossier' },
    { id: 'consultations', label: 'Consultations' },
    { id: 'calendrier', label: 'Calendrier CPN' },
    { id: 'vaccinations', label: 'Vaccinations' },
    { id: 'nourrissons', label: 'Nourrissons' },
    { id: 'accompagnants', label: 'Accompagnants' },
    { id: 'exports', label: 'Exports' },
  ];

  protected readonly REFERENCE_OPTIONS: { value: TypeDateReference; label: string }[] = [
    { value: 'DERNIERES_REGLES', label: 'Dernières règles' },
    { value: 'DATE_PREVUE_ACCOUCHEMENT', label: 'Date prévue d’accouchement' },
    { value: 'NAISSANCE_BEBE', label: 'Naissance du bébé' },
  ];

  protected readonly TYPE_CONSULTATION_CHOICES: { value: TypeConsultation; label: string }[] = [
    { value: 'CPN', label: 'CPN' },
    { value: 'VACCINATION', label: 'Vaccination' },
    { value: 'POSTNATALE', label: 'Post-natale' },
    { value: 'AUTRE', label: 'Autre' },
  ];

  protected readonly CPN_SUPPLEMENTAIRE_CODES = ['CPN5', 'CPN6', 'CPN7', 'CPN8'];

  protected readonly formatIsoDate = formatIsoDate;
  protected readonly referenceLabel = (v: string | null | undefined) => TIPO_REFERENCE_LABELS[v ?? ''] ?? v ?? '—';
  protected readonly echeanceStatutLabel = (v: string) => STATUT_ECHEANCE_LABELS[v] ?? v;
  protected readonly categoryLabel = (v: string) => CATEGORIE_ECHEANCE_LABELS[v] ?? v;
  protected readonly sexeLabel = (v: string) => SEXE_LABELS[v] ?? v;
  protected readonly typeConsultationLabel = (v: string) => TYPE_CONSULTATION_LABELS[v] ?? v;
  protected readonly statutEcheanceTone = (v: string): 'green' | 'amber' | 'red' | 'neutral' => {
    switch (v) {
      case 'REALISEE': return 'green';
      case 'A_VENIR': return 'neutral';
      case 'EN_RETARD': return 'amber';
      case 'ANNULEE': return 'red';
      default: return 'neutral';
    }
  };

  protected readonly mode = signal<Mode>('loading');
  protected readonly tab = signal<TabId>('dossier');

  protected readonly pat = signal<PatienteDetail | null>(null);
  protected readonly rapport = signal<RapportDossierSuiviResponse | null>(null);
  protected readonly recent = signal<RecentEntry | null>(null);

  /* Dossier (création) */
  protected dossierTypeReference: TypeDateReference = 'DERNIERES_REGLES';
  protected dossierDateReference = todayIso();
  protected readonly submittingDossier = signal(false);

  /* Consultation */
  protected readonly showRecordConsultation = signal(false);
  protected readonly savingConsultation = signal(false);
  protected recordConsult = { dateConsultation: todayIso(), typeConsultation: 'CPN' as TypeConsultation, observations: '' };

  /* Calendrier */
  protected readonly showAddCpn = signal(false);
  protected readonly savingCpn = signal(false);
  protected addCpn = { code: 'CPN5', datePrevue: todayIso() };

  /* Vaccinations */
  protected readonly showRecordVaccination = signal(false);
  protected readonly savingVaccination = signal(false);
  protected recordVaccin = { echeanceId: null as number | null, dateAdministration: todayIso(), numeroLot: '', observations: '' };

  /* Nourrissons */
  protected readonly showRecordNourrisson = signal(false);
  protected readonly savingNourrisson = signal(false);
  protected recordNourrisson = { nom: '', sexe: 'FEMININ' as SexeNourrisson, poids: null as number | null, dateNaissance: todayIso() };

  /* ---------- Getters dérivés ---------- */
  protected modeReal(): boolean { return this.mode() === 'real'; }

  /** Backend authentique mais sans dossier enregistré (patiente créée ce session). */
  protected recentRegistered(): boolean { return this.recent() !== null || this.mode() === 'recent'; }

  /** Action de création nourrisson autorisée (patiente réelle, dossier ou pas). */
  protected canCreateNourrisson(): boolean { return this.modeReal() || this.recentRegistered(); }

  protected patienteNom(): string {
    const p = this.pat();
    if (p && (p.prenom || p.nom)) return `${p.prenom} ${p.nom}`.trim();
    const r = this.recent();
    if (r) return `${r.prenom} ${r.nom}`.trim();
    return 'Patiente n° ' + this.patienteId;
  }

  protected subtitle(): string {
    const p = this.pat();
    const r = this.recent();
    const village = p?.village ?? r?.village ?? null;
    const age = p?.age ?? r?.age ?? null;
    const bits = [village ? `${village}` : null, age !== null ? `${age} ans` : null].filter(Boolean);
    return bits.length ? bits.join(' · ') : 'Dossier de suivi patiente';
  }

  protected recentTel(): string | null {
    const p = this.pat();
    if (p?.tel) return p.tel;
    const r = this.recent();
    if (r?.tel) return r.tel;
    return null;
  }

  /** Semaines de grossesse calculées depuis la date prévue d'accouchement — null si indisponibles. */
  protected semaines(): number | null {
    const d = this.dossier()?.datePrevueAccouchement;
    if (!d) return this.pat()?.semaines ?? null;
    const echeance = new Date(d);
    if (isNaN(echeance.getTime())) return this.pat()?.semaines ?? null;
    const fin = echeance.getTime();
    const debut = fin - 280 * 86400000; // +280 jours ≈ grossesse 40 semaines
    const semaines = Math.round((Date.now() - debut) / (7 * 86400000));
    return semaines >= 0 && semaines <= 44 ? semaines : null;
  }
  protected semainesLabel(): string {
    const s = this.semaines();
    return s !== null ? `${s} SA` : '—';
  }
  protected typeGrossesseLabel(): string {
    return this.pat()?.typeGrossesse ?? '—';
  }

  protected dossier(): DossierSuiviDTO | null { return this.rapport()?.dossier ?? this.pat()?.dossier ?? null; }

  protected libelleDateEcheance(): string {
    return formatIsoDate(this.dossier()?.datePrevueAccouchement) ?? formatIsoDate(this.pat()?.dateDebut) ?? '—';
  }

  protected consultations(): { id: number; dateConsultation: string; typeConsultation: string; observations: string | null }[] {
    return this.rapport()?.consultations ?? [];
  }

  protected echeances(): EcheanceSuiviResponse[] {
    return this.rapport()?.echeances ?? [];
  }

  protected vaccinations(): VaccinationResponse[] {
    return this.rapport()?.vaccinations ?? [];
  }

  protected nourrissons(): NourrissonRapportResponse[] {
    return this.rapport()?.nourrissons ?? [];
  }

  protected echeancesVat(): EcheanceSuiviResponse[] {
    return this.echeances().filter((e) => e.categorie === 'VAT');
  }

  /* ---------- Init ---------- */

  ngOnInit(): void {
    this.loadRecent();
    if (!this.patienteId) {
      this.mode.set('missing');
      return;
    }
    this.agentService.detailPatiente(this.patienteId).pipe(
      catchError(() => of(null))
    ).subscribe((d) => {
      if (d) {
        this.pat.set(d);
        this.mode.set('recent');
      } else {
        this.mode.set('missing');
      }
    });

    this.agentService.rapportPatiente(this.patienteId).pipe(
      catchError(() => of(null))
    ).subscribe((rapport) => {
      if (rapport) {
        this.rapport.set(rapport);
        this.mode.set('real');
      } else if (this.mode() === 'recent') {
        // Fiche réelle mais aucun dossier — badge « dossier à créer », actions dossier autorisées
        this.mode.set('recent');
      }
    });
  }

  private loadRecent(): void {
    try {
      const raw = localStorage.getItem(RECENT_PATIENTES_KEY);
      if (!raw) return;
      const map = JSON.parse(raw) as Record<string, RecentEntry>;
      const entry = map[String(this.patienteId)];
      if (entry) this.recent.set(entry);
    } catch { /* ignore */ }
  }

  protected setTab(t: TabId): void { this.tab.set(t); }

  /* ---------- Dossier : création ---------- */
  protected createDossier(): void {
    if (!this.patienteId) return;
    this.submittingDossier.set(true);
    this.agentService.createDossierSuivi(this.patienteId, {
      typeDateReference: this.dossierTypeReference,
      dateReference: this.dossierDateReference,
    }).subscribe({
      next: () => {
        this.submittingDossier.set(false);
        this.toast.success('Dossier de suivi créé.', 'Dossier');
        this.reloadRapport();
      },
      error: () => {
        this.submittingDossier.set(false);
        this.toast.error(
          'Création impossible — vérifiez que la patiente existe dans le backend (mode exemple sur des ids démo).',
          'Dossier'
        );
      },
    });
  }

  /* ---------- Consultations ---------- */
  protected toggleRecordConsultation(): void { this.showRecordConsultation.update((v) => !v); }

  protected recordConsultation(): void {
    const dossier = this.dossier();
    if (!dossier) {
      this.toast.warning('Aucun dossier réel — consultation non enregistrée.', 'Consultation');
      return;
    }
    if (!this.recordConsult.dateConsultation) {
      this.toast.error('La date est obligatoire.', 'Consultation');
      return;
    }
    this.savingConsultation.set(true);
    this.agentService.recordConsultation(dossier.id, {
      dateConsultation: this.recordConsult.dateConsultation,
      typeConsultation: this.recordConsult.typeConsultation,
      observations: this.recordConsult.observations || null,
    }).subscribe({
      next: () => {
        this.savingConsultation.set(false);
        this.showRecordConsultation.set(false);
        this.toast.success('Consultation enregistrée (backend).', 'Consultation');
        this.reloadRapport();
      },
      error: () => {
        this.savingConsultation.set(false);
        this.toast.error('Enregistrement impossible — vérifiez le backend.', 'Consultation');
      },
    });
  }

  /* ---------- Calendrier CPN ---------- */
  protected toggleAddCpn(): void { this.showAddCpn.update((v) => !v); }

  protected genererCalendrier(): void {
    const dossier = this.dossier();
    if (!dossier) {
      this.toast.warning('Aucun dossier réel — calendrier non généré.', 'Calendrier CPN');
      return;
    }
    this.agentService.genererCalendrierCpn(dossier.id).subscribe({
      next: () => {
        this.toast.success('Calendrier CPN généré (backend).', 'Calendrier CPN');
        this.reloadRapport();
      },
      error: () => {
        this.toast.error('Génération impossible — vérifiez le backend (dossier ou patiente réel).', 'Calendrier CPN');
      },
    });
  }

  protected addCpnSupplementaire(): void {
    const dossier = this.dossier();
    if (!dossier) {
      this.toast.warning('Aucun dossier réel — CPN supplémentaire non ajoutée.', 'Calendrier CPN');
      return;
    }
    this.savingCpn.set(true);
    this.agentService.ajouterCpnSupplementaire(dossier.id, {
      code: this.addCpn.code,
      datePrevue: this.addCpn.datePrevue,
    }).subscribe({
      next: () => {
        this.savingCpn.set(false);
        this.showAddCpn.set(false);
        this.toast.success(`${this.addCpn.code} ajoutée au calendrier.`, 'Calendrier CPN');
        this.reloadRapport();
      },
      error: () => {
        this.savingCpn.set(false);
        this.toast.error('Ajout impossible — vérifiez que le dossier existe dans le backend.', 'Calendrier CPN');
      },
    });
  }

  /* ---------- Vaccinations ---------- */
  protected toggleRecordVaccination(): void { this.showRecordVaccination.update((v) => !v); }

  protected recordVaccination(): void {
    if (!this.recordVaccin.echeanceId) {
      this.toast.error('Choisissez une échéance VAT avant d’enregistrer.', 'Vaccination');
      return;
    }
    this.savingVaccination.set(true);
    this.agentService.enregistrerVaccination(this.recordVaccin.echeanceId, {
      dateAdministration: this.recordVaccin.dateAdministration,
      numeroLot: this.recordVaccin.numeroLot || null,
      observations: this.recordVaccin.observations || null,
    }).subscribe({
      next: () => {
        this.savingVaccination.set(false);
        this.showRecordVaccination.set(false);
        this.toast.success('Vaccination enregistrée (backend).', 'Vaccination');
        this.reloadRapport();
      },
      error: () => {
        this.savingVaccination.set(false);
        this.toast.error('Enregistrement impossible — vérifiez le backend.', 'Vaccination');
      },
    });
  }

  /* ---------- Nourrissons ---------- */
  protected toggleRecordNourrisson(): void { this.showRecordNourrisson.update((v) => !v); }

  protected submitNourrisson(): void {
    if (!this.canCreateNourrisson()) {
      this.toast.warning('Aucune patiente réelle associée — ajoutez d’abord la patiente côté backend.', 'Nourrisson');
      return;
    }
    if (!this.recordNourrisson.nom.trim() || !this.recordNourrisson.dateNaissance) {
      this.toast.error('Le nom et la date de naissance sont obligatoires.', 'Nourrisson');
      return;
    }
    this.savingNourrisson.set(true);
    this.agentService.createNourrisson(this.patienteId, {
      nom: this.recordNourrisson.nom.trim(),
      sexe: this.recordNourrisson.sexe,
      poids: this.recordNourrisson.poids ?? null,
      dateNaissance: this.recordNourrisson.dateNaissance,
    }).subscribe({
      next: () => {
        this.savingNourrisson.set(false);
        this.showRecordNourrisson.set(false);
        this.recordNourrisson = { nom: '', sexe: 'FEMININ', poids: null, dateNaissance: todayIso() };
        this.toast.success('Nourrisson enregistré (backend).', 'Nourrisson');
        this.reloadRapport();
      },
      error: () => {
        this.savingNourrisson.set(false);
        this.toast.error('Création impossible — vérifiez le backend.', 'Nourrisson');
      },
    });
  }

  /* ---------- Exports ---------- */
  protected exportPdf(): void {
    if (!this.modeReal()) return;
    this.agentService.exportPdf(this.patienteId).subscribe({
      next: ({ blob, filename }) => this.downloadBlob(blob, filename),
      error: () => this.toast.error('Export PDF impossible — vérifiez le backend.', 'Exports'),
    });
  }

  protected exportExcel(): void {
    if (!this.modeReal()) return;
    this.agentService.exportExcel(this.patienteId).subscribe({
      next: ({ blob, filename }) => this.downloadBlob(blob, filename),
      error: () => this.toast.error('Export Excel impossible — vérifiez le backend.', 'Exports'),
    });
  }

  private downloadBlob(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  protected professionnelLabel(v: VaccinationResponse): string {
    const nom = v.professionnelNom ?? '';
    const prenom = v.professionnelPrenom ?? '';
    const both = `${prenom} ${nom}`.trim();
    return both ? `· ${both}` : '';
  }

  private reloadRapport(): void {
    this.agentService.rapportPatiente(this.patienteId).pipe(
      catchError(() => of(null))
    ).subscribe((rapport) => {
      if (rapport) this.rapport.set(rapport);
    });
  }
}
