import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { ToastService } from '../../../../core/services/toast.service';
import {
  BadgeTone,
  StatusBadgeComponent,
} from '../../../../shared/components/status-badge/status-badge.component';
import { Csps } from '../../../admin/models/admin.models';
import { AdminApiService } from '../../../admin/services/admin-api.service';
import {
  ExecutionLotResponse,
  FOURNISSEUR_LABELS,
  FournisseurCommunication,
  RESULTAT_APPEL_LABELS,
  RappelResponse,
  STATUT_RAPPEL_LABELS,
  StatutExecutionRappel,
  SuiviCommunicationsAdminResponse,
} from '../../models/communication.models';
import { CommunicationApiService } from '../../services/communication-api.service';

type ActiveTab = 'file' | 'chaine' | 'urgence' | 'supervision';

@Component({
  selector: 'app-communications-dashboard',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, StatusBadgeComponent],
  template: `
    <section class="sm-page-header header-row">
      <div>
        <h1>Communications &amp; Rappels</h1>
        <p>Orchestration SMS Orange / BBG secours et appels vocaux Plivo</p>
      </div>

      <button
        type="button"
        class="sm-btn sm-btn-primary"
        [disabled]="runningQueue()"
        (click)="executerFile()"
      >
        @if (runningQueue()) {
          <span class="sm-spinner" aria-hidden="true"></span>
          <span>Exécution...</span>
        } @else {
          <span>Exécuter la file maintenant</span>
        }
      </button>
    </section>

    @if (lastExecution(); as exec) {
      <div class="sm-alert sm-alert-info lot-banner" role="status">
        <div>
          <strong>Dernier cycle du planificateur : {{ exec.traites }} rappel(s) examiné(s)</strong>
          <span>
            Envoyés : {{ exec.envoyes }} · Échecs : {{ exec.echoues }} ·
            Reportés hors plage horaire : {{ exec.reportesHorsPlage }} ·
            En attente du SMS parent : {{ exec.enAttenteParent }}
          </span>
        </div>
      </div>
    }

    <div class="tabs-bar" role="tablist" aria-label="Sections communications">
      <button
        type="button"
        role="tab"
        class="sm-chip"
        [class.active]="activeTab() === 'file'"
        [attr.aria-selected]="activeTab() === 'file'"
        (click)="activeTab.set('file')"
      >
        File &amp; Historique ({{ totalRappels() }})
      </button>
      <button
        type="button"
        role="tab"
        class="sm-chip"
        [class.active]="activeTab() === 'chaine'"
        [attr.aria-selected]="activeTab() === 'chaine'"
        (click)="activeTab.set('chaine')"
      >
        Programmer SMS + Appel
      </button>
      <button
        type="button"
        role="tab"
        class="sm-chip"
        [class.active]="activeTab() === 'urgence'"
        [attr.aria-selected]="activeTab() === 'urgence'"
        (click)="activeTab.set('urgence')"
      >
        Appel d'alerte critique
      </button>
      @if (isAdmin()) {
        <button
          type="button"
          role="tab"
          class="sm-chip"
          [class.active]="activeTab() === 'supervision'"
          [attr.aria-selected]="activeTab() === 'supervision'"
          (click)="ouvrirSupervision()"
        >
          Supervision passerelles
          @if (suiviAdmin()?.incidentsNonResolus; as inc) {
            <span class="tab-dot">{{ inc }}</span>
          }
        </button>
      }
    </div>

    <!-- ONGLET 1 : FILE & HISTORIQUE -->
    @if (activeTab() === 'file') {
      <section class="sm-card">
        <div class="toolbar">
          <div class="sm-chips" role="group" aria-label="Filtrer par statut">
            <button type="button" class="sm-chip" [class.active]="filterStatut() === null" (click)="filtrerStatut(null)">
              Tous
            </button>
            <button type="button" class="sm-chip" [class.active]="filterStatut() === 'PROGRAMME'" (click)="filtrerStatut('PROGRAMME')">
              Programmés
            </button>
            <button type="button" class="sm-chip" [class.active]="filterStatut() === 'ENVOYE'" (click)="filtrerStatut('ENVOYE')">
              Envoyés
            </button>
            <button type="button" class="sm-chip" [class.active]="filterStatut() === 'ECHEC'" (click)="filtrerStatut('ECHEC')">
              Échecs
            </button>
            <button type="button" class="sm-chip" [class.active]="filterStatut() === 'ANNULE'" (click)="filtrerStatut('ANNULE')">
              Annulés
            </button>
          </div>

          <div class="toolbar-right">
            <input
              type="number"
              min="1"
              class="sm-input rdv-input"
              aria-label="Filtrer par ID rendez-vous"
              placeholder="ID RDV"
              [(ngModel)]="filterRdvId"
            />
            <button type="button" class="sm-btn sm-btn-ghost sm-btn-sm" (click)="chargerRappels(0)">
              Filtrer
            </button>
          </div>
        </div>

        @if (loadingList()) {
          <div class="state-row">
            <span class="sm-spinner" aria-hidden="true"></span>
            <span>Chargement des rappels...</span>
          </div>
        } @else if (rappels().length === 0) {
          <p class="empty-msg">Aucun rappel enregistré pour ces critères.</p>
        } @else {
          <div class="sm-table-wrap">
            <table class="sm-table">
              <thead>
                <tr>
                  <th>Canal</th>
                  <th>Destinataire</th>
                  <th>Statut</th>
                  <th>Passerelle</th>
                  <th>Contenu / Résultat</th>
                  <th>Programmation</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (r of rappels(); track r.id) {
                  <tr>
                    <td>
                      <app-status-badge [tone]="r.typeRappel === 'SMS' ? 'teal' : 'blue'">
                        {{ r.typeRappel === 'SMS' ? 'SMS' : 'Appel vocal' }}
                      </app-status-badge>
                      <div class="cell-sub">
                        #{{ r.id }}
                        @if (r.rendezVousId) {
                          · RDV #{{ r.rendezVousId }}
                        }
                      </div>
                    </td>
                    <td>
                      <strong>{{ r.destinataireNom || 'Patiente' }}</strong>
                      <div class="cell-sub">
                        {{ r.destinataireTelephone }} ({{ r.typeDestinataire === 'ACCOMPAGNANT' ? 'Accompagnant' : 'Patiente' }})
                      </div>
                    </td>
                    <td>
                      <app-status-badge [tone]="statutTone(r.statutExecution)" [dot]="true">
                        {{ statutLabel(r.statutExecution) }}
                      </app-status-badge>
                      <div class="cell-sub">Essai {{ r.nombreTentatives }}/{{ r.maxTentatives }}</div>
                    </td>
                    <td>
                      <div>{{ fournisseurLabel(r.fournisseurUtilise) }}</div>
                      @if (r.basculementSecours) {
                        <app-status-badge tone="amber">Secours BBG</app-status-badge>
                      }
                    </td>
                    <td class="msg-col">
                      @if (r.contenuSms) {
                        <div class="msg-preview">{{ r.contenuSms }}</div>
                      } @else if (r.scriptVocal) {
                        <div class="msg-preview">{{ r.scriptVocal }}</div>
                      }
                      @if (r.resultatAppel) {
                        <div class="cell-sub">
                          <strong>{{ resultatLabel(r.resultatAppel) }}</strong>
                          @if (r.escaladeEffectuee) {
                            · Escalade accompagnant
                          }
                        </div>
                      }
                      @if (r.derniereErreur) {
                        <div class="err-sub">{{ r.derniereErreur }}</div>
                      }
                    </td>
                    <td class="nowrap">
                      <div>{{ formatDate(r.dateProgrammation) }}</div>
                      @if (r.dateDeclenchement) {
                        <div class="cell-sub">Envoyé : {{ formatDate(r.dateDeclenchement) }}</div>
                      }
                    </td>
                    <td>
                      <div class="row-actions">
                        @if (r.statutExecution === 'ECHEC' || r.statutExecution === 'PROGRAMME') {
                          <button type="button" class="sm-btn sm-btn-ghost sm-btn-sm" (click)="relancer(r)">
                            Relancer
                          </button>
                        }
                        @if (r.typeRappel === 'APPEL_VOCAL' && r.statutExecution === 'ENVOYE' && r.resultatAppel === 'EN_ATTENTE') {
                          <button type="button" class="sm-btn sm-btn-teal sm-btn-sm" (click)="simulerDtmf(r, '1', true)">
                            Touche 1
                          </button>
                          <button type="button" class="sm-btn sm-btn-outline sm-btn-sm" (click)="simulerDtmf(r, '2', true)">
                            Touche 2
                          </button>
                          <button type="button" class="sm-btn sm-btn-danger sm-btn-sm" (click)="simulerDtmf(r, null, false)">
                            Sans réponse
                          </button>
                        }
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <div class="pagination">
            <button
              type="button"
              class="sm-btn sm-btn-ghost sm-btn-sm"
              [disabled]="currentPage() <= 0"
              (click)="chargerRappels(currentPage() - 1)"
            >
              ← Précédent
            </button>
            <span class="page-info">
              Page {{ currentPage() + 1 }} / {{ Math.max(totalPages(), 1) }}
            </span>
            <button
              type="button"
              class="sm-btn sm-btn-ghost sm-btn-sm"
              [disabled]="currentPage() + 1 >= totalPages()"
              (click)="chargerRappels(currentPage() + 1)"
            >
              Suivant →
            </button>
          </div>
        }
      </section>
    }

    <!-- ONGLET 2 : PROGRAMMER UNE CHAINE SMS -> APPEL -->
    @if (activeTab() === 'chaine') {
      <section class="sm-card" aria-labelledby="chaine-title">
        <div class="sm-card-header">
          <h2 id="chaine-title">Programmer une chaîne SMS puis Appel vocal</h2>
          <app-status-badge tone="emerald">Plages 08h-19h SMS / 09h-18h Appel</app-status-badge>
        </div>

        @if (chaineError(); as err) {
          <div class="sm-alert sm-alert-danger form-alert" role="alert">
            <span>{{ err }}</span>
          </div>
        }

        <form [formGroup]="chaineForm" (ngSubmit)="programmerChaine()" novalidate>
          <div class="form-grid">
            <div class="sm-field">
              <label class="sm-label" for="ch-rdv">ID Rendez-vous</label>
              <input id="ch-rdv" type="number" min="1" class="sm-input" formControlName="rendezVousId" required />
            </div>

            <div class="sm-field">
              <label class="sm-label" for="ch-csps">CSPS</label>
              @if (isAdmin() && cspsList().length > 0) {
                <select id="ch-csps" class="sm-select" formControlName="cspsId" (change)="syncCspsName()">
                  @for (c of cspsList(); track c.id) {
                    <option [ngValue]="c.id">{{ c.nom }} ({{ c.localite }})</option>
                  }
                </select>
              } @else {
                <input id="ch-csps" type="number" min="1" class="sm-input" formControlName="cspsId" required />
              }
            </div>

            <div class="sm-field">
              <label class="sm-label" for="ch-nom-csps">Nom du CSPS (affiché dans le SMS)</label>
              <input id="ch-nom-csps" type="text" class="sm-input" formControlName="nomCsps" required placeholder="CSPS de Pissy" />
            </div>

            <div class="sm-field">
              <label class="sm-label" for="ch-docs">Documents à apporter</label>
              <input id="ch-docs" type="text" class="sm-input" formControlName="documentsAApporter" placeholder="Carnet de santé" />
            </div>

            <div class="sm-field">
              <label class="sm-label" for="ch-date">Date du rendez-vous</label>
              <input id="ch-date" type="text" class="sm-input" formControlName="dateRendezVous" required placeholder="29/12/2026" />
            </div>

            <div class="sm-field">
              <label class="sm-label" for="ch-heure">Heure du rendez-vous</label>
              <input id="ch-heure" type="text" class="sm-input" formControlName="heureRendezVous" required placeholder="09h00" />
            </div>

            <div class="sm-field">
              <label class="sm-label" for="ch-pat-nom">Nom patiente</label>
              <input id="ch-pat-nom" type="text" class="sm-input" formControlName="patienteNom" placeholder="Aïcha Sawadogo" />
            </div>

            <div class="sm-field">
              <label class="sm-label" for="ch-pat-tel">Téléphone patiente</label>
              <input id="ch-pat-tel" type="text" class="sm-input" formControlName="patienteTelephone" required placeholder="+226 70 12 34 56" />
            </div>

            <div class="sm-field">
              <label class="sm-label" for="ch-acc-nom">Nom accompagnant (optionnel)</label>
              <input id="ch-acc-nom" type="text" class="sm-input" formControlName="accompagnantNom" placeholder="Moussa Sawadogo" />
            </div>

            <div class="sm-field">
              <label class="sm-label" for="ch-acc-tel">Téléphone accompagnant (optionnel)</label>
              <input id="ch-acc-tel" type="text" class="sm-input" formControlName="accompagnantTelephone" placeholder="+226 76 54 32 10" />
            </div>

            <div class="sm-field form-grid__full">
              <div class="sms-label-row">
                <label class="sm-label" for="ch-sms">Message SMS personnalisé (optionnel)</label>
                <span class="sms-counter" [class.sms-counter--over]="smsLength() > 160">
                  {{ smsLength() }} / 160 caractères
                </span>
              </div>
              <textarea
                id="ch-sms"
                class="sm-textarea"
                rows="3"
                formControlName="contenuSmsPersonnalise"
                placeholder="Laisser vide pour utiliser le modèle sécurisé SafeMama (sans donnée médicale sensible)"
              ></textarea>
            </div>
          </div>

          <div class="checks-row">
            <label class="check-label">
              <input type="checkbox" formControlName="inclureAppelVocal" />
              <span>Enchaîner un appel vocal de confirmation (touches 1 / 2) après le SMS</span>
            </label>

            <label class="check-label">
              <input type="checkbox" formControlName="notifierAccompagnantDesLeDepart" />
              <span>Programmer aussi un appel direct à l'accompagnant</span>
            </label>
          </div>

          <div class="form-footer">
            <button type="submit" class="sm-btn sm-btn-primary" [disabled]="savingChaine() || smsLength() > 160">
              @if (savingChaine()) {
                <span class="sm-spinner" aria-hidden="true"></span>
                <span>Programmation...</span>
              } @else {
                <span>Programmer la chaîne de rappel</span>
              }
            </button>
          </div>
        </form>
      </section>
    }

    <!-- ONGLET 3 : APPEL D'ALERTE CRITIQUE -->
    @if (activeTab() === 'urgence') {
      <section class="sm-card" aria-labelledby="urg-title">
        <div class="sm-card-header">
          <h2 id="urg-title">Déclencher un appel d'alerte critique</h2>
          <app-status-badge tone="red" [dot]="true">Prioritaire 24h/24</app-status-badge>
        </div>

        <div class="sm-alert sm-alert-warning form-alert">
          <span>
            Confidentialité : l'appel invite immédiatement la patiente et son accompagnant à se rendre au CSPS sans jamais prononcer de symptôme ni de diagnostic.
          </span>
        </div>

        @if (urgenceError(); as err) {
          <div class="sm-alert sm-alert-danger form-alert" role="alert">
            <span>{{ err }}</span>
          </div>
        }

        <form [formGroup]="urgenceForm" (ngSubmit)="declencherAlerte()" novalidate>
          <div class="form-grid">
            <div class="sm-field">
              <label class="sm-label" for="u-nom">Nom patiente</label>
              <input id="u-nom" type="text" class="sm-input" formControlName="patienteNom" placeholder="Aïcha Sawadogo" />
            </div>

            <div class="sm-field">
              <label class="sm-label" for="u-tel">Téléphone patiente</label>
              <input id="u-tel" type="text" class="sm-input" formControlName="patienteTelephone" required placeholder="+226 70 12 34 56" />
            </div>

            <div class="sm-field">
              <label class="sm-label" for="u-csps">Nom du CSPS</label>
              <input id="u-csps" type="text" class="sm-input" formControlName="nomCsps" placeholder="CSPS de Pissy" />
            </div>

            <div class="sm-field">
              <label class="sm-label" for="u-acc-tel">Téléphone accompagnant (optionnel)</label>
              <input id="u-acc-tel" type="text" class="sm-input" formControlName="accompagnantTelephone" placeholder="+226 76 54 32 10" />
            </div>
          </div>

          <div class="form-footer">
            <button type="submit" class="sm-btn sm-btn-danger" [disabled]="savingUrgence()">
              @if (savingUrgence()) {
                <span class="sm-spinner" aria-hidden="true"></span>
                <span>Appel en cours...</span>
              } @else {
                <span>Lancer l'appel d'alerte critique</span>
              }
            </button>
          </div>
        </form>
      </section>
    }

    <!-- ONGLET 4 : SUPERVISION ADMIN (ADM-06) -->
    @if (activeTab() === 'supervision' && isAdmin()) {
      @if (loadingAdmin()) {
        <div class="sm-card state-row">
          <span class="sm-spinner" aria-hidden="true"></span>
          <span>Chargement de la supervision...</span>
        </div>
      } @else if (suiviAdmin(); as s) {
        <section class="sup-grid">
          <div class="sup-kpi"><span>Total rappels</span><strong>{{ s.total }}</strong></div>
          <div class="sup-kpi sup-kpi--green"><span>Envoyés</span><strong>{{ s.envoyes }}</strong></div>
          <div class="sup-kpi"><span>Programmés</span><strong>{{ s.programmes }}</strong></div>
          <div class="sup-kpi sup-kpi--red"><span>Échecs</span><strong>{{ s.echecs }}</strong></div>
          <div class="sup-kpi sup-kpi--amber"><span>Basculements BBG</span><strong>{{ s.basculementsSecours }}</strong></div>
          <div class="sup-kpi"><span>Mode actif</span><strong>{{ s.modeExecution }}</strong></div>
        </section>

        <section class="sm-card sup-card">
          <div class="sm-card-header">
            <h2>État des passerelles télécom</h2>
            <button type="button" class="sm-btn sm-btn-ghost sm-btn-sm" (click)="chargerSuiviAdmin()">
              Actualiser
            </button>
          </div>

          <div class="providers-grid">
            @for (p of s.fournisseurs; track p.fournisseur) {
              <article class="provider-box">
                <div class="provider-top">
                  <strong>{{ fournisseurLabel(p.fournisseur) }}</strong>
                  <app-status-badge [tone]="p.incidentOuvert || p.panneSimulee ? 'red' : 'green'" [dot]="true">
                    {{ p.panneSimulee ? 'Panne simulée' : p.incidentOuvert ? 'Incident ouvert' : 'Opérationnel' }}
                  </app-status-badge>
                </div>

                <p class="cell-sub">
                  {{ p.secours ? 'Passerelle de secours automatique' : 'Passerelle principale' }}
                </p>

                @if (s.modeExecution === 'mock' && (p.fournisseur === 'ORANGE_SMS' || p.fournisseur === 'PLIVO_VOICE')) {
                  <button
                    type="button"
                    class="sm-btn sm-btn-sm"
                    [class.sm-btn-outline]="!p.panneSimulee"
                    [class.sm-btn-teal]="p.panneSimulee"
                    (click)="basculerSimulationPanne(p.fournisseur, !p.panneSimulee)"
                  >
                    {{ p.panneSimulee ? 'Rétablir le fournisseur' : 'Simuler une panne (démo)' }}
                  </button>
                }
              </article>
            }
          </div>
        </section>

        <section class="sm-card">
          <div class="sm-card-header">
            <h2>Incidents fournisseurs</h2>
          </div>

          @if (s.derniersIncidents.length === 0) {
            <p class="empty-msg">Aucun incident fournisseur enregistré.</p>
          } @else {
            <div class="sm-table-wrap">
              <table class="sm-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Principal → Secours</th>
                    <th>Basculement</th>
                    <th>Erreur</th>
                    <th>État</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  @for (inc of s.derniersIncidents; track inc.id) {
                    <tr>
                      <td class="nowrap">{{ formatDate(inc.dateIncident) }}</td>
                      <td>
                        {{ fournisseurLabel(inc.fournisseurPrincipal) }}
                        @if (inc.fournisseurSecours) {
                          → {{ fournisseurLabel(inc.fournisseurSecours) }}
                        }
                      </td>
                      <td>
                        <app-status-badge [tone]="inc.basculementReussi ? 'green' : 'red'">
                          {{ inc.basculementReussi ? 'Secours réussi' : 'Non secouru' }}
                        </app-status-badge>
                      </td>
                      <td>{{ inc.messageErreur }}</td>
                      <td>
                        <app-status-badge [tone]="inc.resolu ? 'neutral' : 'red'" [dot]="!inc.resolu">
                          {{ inc.resolu ? 'Résolu' : 'Ouvert' }}
                        </app-status-badge>
                      </td>
                      <td>
                        @if (!inc.resolu) {
                          <button type="button" class="sm-btn sm-btn-teal sm-btn-sm" (click)="resoudreIncident(inc.id)">
                            Résoudre
                          </button>
                        } @else {
                          <span class="cell-sub">-</span>
                        }
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>
      }
    }
  `,
  styles: `
    .header-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      flex-wrap: wrap;
      gap: 14px;
    }

    .lot-banner {
      margin-bottom: 16px;
    }

    .tabs-bar {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 18px;
    }

    .tab-dot {
      display: inline-grid;
      place-items: center;
      min-width: 20px;
      height: 20px;
      padding: 0 5px;
      border-radius: 999px;
      background: var(--sm-red);
      color: #ffffff;
      font-size: 11px;
      font-weight: 700;
    }

    .toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 16px;
    }

    .toolbar-right {
      display: flex;
      gap: 8px;
      align-items: center;
    }

    .rdv-input {
      width: 120px;
    }

    .state-row {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 20px 0;
      color: var(--sm-muted);
    }

    .empty-msg {
      margin: 18px 0;
      color: var(--sm-muted);
      text-align: center;
    }

    .cell-sub {
      font-size: 12px;
      color: var(--sm-muted);
      margin-top: 2px;
    }

    .err-sub {
      font-size: 12px;
      color: var(--sm-red-text);
      margin-top: 3px;
    }

    .msg-col {
      max-width: 280px;
    }

    .msg-preview {
      font-size: 13px;
      color: var(--sm-ink-soft);
      line-height: 1.4;
    }

    .nowrap {
      white-space: nowrap;
    }

    .row-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .pagination {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 16px;
      padding-top: 14px;
      border-top: 1px solid var(--sm-border);
    }

    .page-info {
      font-size: 13px;
      font-weight: 600;
      color: var(--sm-ink-soft);
    }

    .form-alert {
      margin-bottom: 16px;
    }

    .form-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0 16px;
    }

    .form-grid__full {
      grid-column: 1 / -1;
    }

    .sms-label-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
    }

    .sms-counter {
      font-size: 12px;
      font-weight: 700;
      color: var(--sm-teal-dark);
    }

    .sms-counter--over {
      color: var(--sm-red-text);
    }

    .checks-row {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin-bottom: 16px;
    }

    .check-label {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-height: 44px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;

      input {
        width: 18px;
        height: 18px;
        accent-color: var(--sm-green-text);
      }
    }

    .form-footer {
      display: flex;
      justify-content: flex-end;
    }

    .sup-grid {
      display: grid;
      grid-template-columns: repeat(6, minmax(0, 1fr));
      gap: 12px;
      margin-bottom: 18px;
    }

    .sup-kpi {
      padding: 14px 16px;
      border-radius: 14px;
      background: #ffffff;
      border: 1px solid var(--sm-border);

      span {
        display: block;
        font-size: 12px;
        color: var(--sm-muted);
      }

      strong {
        font-size: 22px;
        color: var(--sm-ink);
      }
    }

    .sup-kpi--green strong { color: var(--sm-green-text); }
    .sup-kpi--red strong { color: var(--sm-red-text); }
    .sup-kpi--amber strong { color: var(--sm-amber-text); }

    .sup-card {
      margin-bottom: 18px;
    }

    .providers-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 14px;
    }

    .provider-box {
      padding: 16px;
      border-radius: 14px;
      border: 1px solid var(--sm-border);
      background: #F8FBFA;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .provider-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    @media (max-width: 1020px) {
      .sup-grid {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
      .providers-grid {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 720px) {
      .form-grid {
        grid-template-columns: 1fr;
      }
      .sup-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
  `,
})
export class CommunicationsDashboardComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly commApi = inject(CommunicationApiService);
  private readonly adminApi = inject(AdminApiService);
  private readonly authService = inject(AuthService);
  private readonly toast = inject(ToastService);

  protected readonly Math = Math;
  protected readonly isAdmin = computed(() => this.authService.userRole() === 'ADMIN');

  protected readonly activeTab = signal<ActiveTab>('file');
  protected readonly cspsList = signal<Csps[]>([]);

  protected readonly rappels = signal<RappelResponse[]>([]);
  protected readonly loadingList = signal(false);
  protected readonly currentPage = signal(0);
  protected readonly totalPages = signal(0);
  protected readonly totalRappels = signal(0);
  protected readonly filterStatut = signal<StatutExecutionRappel | null>(null);
  protected filterRdvId: number | null = null;

  protected readonly runningQueue = signal(false);
  protected readonly lastExecution = signal<ExecutionLotResponse | null>(null);

  protected readonly savingChaine = signal(false);
  protected readonly chaineError = signal<string | null>(null);
  protected readonly smsTextValue = signal('');
  protected readonly smsLength = computed(() => this.smsTextValue().length);

  protected readonly savingUrgence = signal(false);
  protected readonly urgenceError = signal<string | null>(null);

  protected readonly loadingAdmin = signal(false);
  protected readonly suiviAdmin = signal<SuiviCommunicationsAdminResponse | null>(null);

  protected readonly chaineForm = this.fb.nonNullable.group({
    rendezVousId: [1, [Validators.required, Validators.min(1)]],
    cspsId: [1, [Validators.required, Validators.min(1)]],
    nomCsps: ['CSPS de Pissy', [Validators.required]],
    dateRendezVous: ['29/12/2026', [Validators.required]],
    heureRendezVous: ['09h00', [Validators.required]],
    documentsAApporter: ['Carnet de santé'],
    patienteNom: [''],
    patienteTelephone: ['', [Validators.required]],
    accompagnantNom: [''],
    accompagnantTelephone: [''],
    contenuSmsPersonnalise: [''],
    inclureAppelVocal: [true],
    notifierAccompagnantDesLeDepart: [false],
  });

  protected readonly urgenceForm = this.fb.nonNullable.group({
    patienteNom: [''],
    patienteTelephone: ['', [Validators.required]],
    nomCsps: ['CSPS de Pissy'],
    accompagnantTelephone: [''],
  });

  constructor() {
    this.chaineForm.controls.contenuSmsPersonnalise.valueChanges.subscribe((val) => {
      this.smsTextValue.set(val);
    });
  }

  ngOnInit(): void {
    const user = this.authService.currentUser();
    if (user?.cspsId) {
      this.chaineForm.patchValue({
        cspsId: user.cspsId,
        nomCsps: user.cspsNom ?? 'CSPS',
      });
      this.urgenceForm.patchValue({
        nomCsps: user.cspsNom ?? 'CSPS',
      });
    }

    if (this.isAdmin()) {
      this.adminApi.listerCsps(true).subscribe({
        next: (list) => {
          this.cspsList.set(list);
          if (list.length > 0) {
            this.chaineForm.patchValue({
              cspsId: list[0].id,
              nomCsps: list[0].nom,
            });
          }
        },
      });
      this.chargerSuiviAdmin();
    }

    this.chargerRappels(0);
  }

  protected chargerRappels(page: number): void {
    this.loadingList.set(true);
    this.commApi
      .listerRappels({
        statut: this.filterStatut(),
        rendezVousId: this.filterRdvId,
        page,
        size: 15,
      })
      .pipe(finalize(() => this.loadingList.set(false)))
      .subscribe({
        next: (res) => {
          this.rappels.set(res.content);
          this.currentPage.set(res.page.number);
          this.totalPages.set(res.page.totalPages);
          this.totalRappels.set(res.page.totalElements);
        },
        error: (err: unknown) => this.toast.error(this.authService.parseError(err).message),
      });
  }

  protected filtrerStatut(statut: StatutExecutionRappel | null): void {
    this.filterStatut.set(statut);
    this.chargerRappels(0);
  }

  protected executerFile(): void {
    this.runningQueue.set(true);
    this.commApi
      .executerFile()
      .pipe(finalize(() => this.runningQueue.set(false)))
      .subscribe({
        next: (res) => {
          this.lastExecution.set(res);
          this.toast.success(`Cycle terminé : ${res.envoyes} envoyé(s), ${res.echoues} échec(s).`);
          this.chargerRappels(this.currentPage());
          if (this.isAdmin()) {
            this.chargerSuiviAdmin();
          }
        },
        error: (err: unknown) => this.toast.error(this.authService.parseError(err).message),
      });
  }

  protected relancer(rappel: RappelResponse): void {
    this.commApi.relancerRappel(rappel.id).subscribe({
      next: (updated) => {
        this.toast.success(`Rappel #${updated.id} : ${this.statutLabel(updated.statutExecution)}.`);
        this.chargerRappels(this.currentPage());
        if (this.isAdmin()) {
          this.chargerSuiviAdmin();
        }
      },
      error: (err: unknown) => this.toast.error(this.authService.parseError(err).message),
    });
  }

  protected simulerDtmf(rappel: RappelResponse, touche: string | null, repondu: boolean): void {
    this.commApi
      .enregistrerRetourAppel(rappel.id, {
        referenceExterne: rappel.referenceExterne,
        toucheDtmf: touche,
        repondu,
      })
      .subscribe({
        next: (updated) => {
          this.toast.success(
            `Retour vocal enregistré : ${this.resultatLabel(updated.resultatAppel)}.`
          );
          this.chargerRappels(this.currentPage());
        },
        error: (err: unknown) => this.toast.error(this.authService.parseError(err).message),
      });
  }

  protected syncCspsName(): void {
    const id = this.chaineForm.controls.cspsId.value;
    const match = this.cspsList().find((c) => c.id === Number(id));
    if (match) {
      this.chaineForm.controls.nomCsps.setValue(match.nom);
    }
  }

  protected programmerChaine(): void {
    this.chaineError.set(null);
    if (this.chaineForm.invalid) {
      this.chaineForm.markAllAsTouched();
      this.chaineError.set('Veuillez remplir tous les champs obligatoires.');
      return;
    }

    const v = this.chaineForm.getRawValue();
    this.savingChaine.set(true);

    this.commApi
      .programmerChaine({
        rendezVousId: Number(v.rendezVousId),
        patienteId: null,
        cspsId: Number(v.cspsId),
        nomCsps: v.nomCsps.trim(),
        dateRendezVous: v.dateRendezVous.trim(),
        heureRendezVous: v.heureRendezVous.trim(),
        documentsAApporter: v.documentsAApporter.trim() || null,
        patienteNom: v.patienteNom.trim() || null,
        patienteTelephone: v.patienteTelephone.trim(),
        accompagnantNom: v.accompagnantNom.trim() || null,
        accompagnantTelephone: v.accompagnantTelephone.trim() || null,
        dateEnvoiSms: null,
        dateAppelConfirmation: null,
        inclureAppelVocal: v.inclureAppelVocal,
        notifierAccompagnantDesLeDepart: v.notifierAccompagnantDesLeDepart,
        contenuSmsPersonnalise: v.contenuSmsPersonnalise.trim() || null,
        maxTentatives: 3,
      })
      .pipe(finalize(() => this.savingChaine.set(false)))
      .subscribe({
        next: () => {
          this.toast.success('Chaîne de rappel programmée avec succès.');
          this.activeTab.set('file');
          this.chargerRappels(0);
          if (this.isAdmin()) {
            this.chargerSuiviAdmin();
          }
        },
        error: (err: unknown) => {
          this.chaineError.set(this.authService.parseError(err).message);
        },
      });
  }

  protected declencherAlerte(): void {
    this.urgenceError.set(null);
    if (this.urgenceForm.invalid) {
      this.urgenceForm.markAllAsTouched();
      this.urgenceError.set('Le numéro de téléphone de la patiente est obligatoire.');
      return;
    }

    const v = this.urgenceForm.getRawValue();
    const user = this.authService.currentUser();
    this.savingUrgence.set(true);

    this.commApi
      .declencherAlerteCritique({
        patienteId: null,
        cspsId: user?.cspsId ?? this.cspsList()[0]?.id ?? null,
        nomCsps: v.nomCsps.trim() || null,
        patienteNom: v.patienteNom.trim() || null,
        patienteTelephone: v.patienteTelephone.trim(),
        accompagnantNom: null,
        accompagnantTelephone: v.accompagnantTelephone.trim() || null,
        executerImmediatement: true,
      })
      .pipe(finalize(() => this.savingUrgence.set(false)))
      .subscribe({
        next: (r) => {
          this.toast.success(`Appel d'alerte critique #${r.id} déclenché.`);
          this.activeTab.set('file');
          this.chargerRappels(0);
        },
        error: (err: unknown) => {
          this.urgenceError.set(this.authService.parseError(err).message);
        },
      });
  }

  protected ouvrirSupervision(): void {
    this.activeTab.set('supervision');
    this.chargerSuiviAdmin();
  }

  protected chargerSuiviAdmin(): void {
    this.loadingAdmin.set(true);
    this.commApi
      .consulterSuiviAdmin()
      .pipe(finalize(() => this.loadingAdmin.set(false)))
      .subscribe({
        next: (data) => this.suiviAdmin.set(data),
        error: (err: unknown) => this.toast.error(this.authService.parseError(err).message),
      });
  }

  protected basculerSimulationPanne(
    fournisseur: FournisseurCommunication,
    panneActive: boolean
  ): void {
    this.commApi.simulerPanne({ fournisseur, panneActive }).subscribe({
      next: () => {
        this.toast.info(
          panneActive
            ? `Panne simulée activée sur ${this.fournisseurLabel(fournisseur)}.`
            : `${this.fournisseurLabel(fournisseur)} rétabli.`
        );
        this.chargerSuiviAdmin();
      },
      error: (err: unknown) => this.toast.error(this.authService.parseError(err).message),
    });
  }

  protected resoudreIncident(id: number): void {
    this.commApi.resoudreIncident(id).subscribe({
      next: () => {
        this.toast.success(`Incident #${id} marqué comme résolu.`);
        this.chargerSuiviAdmin();
      },
      error: (err: unknown) => this.toast.error(this.authService.parseError(err).message),
    });
  }

  protected statutLabel(statut: StatutExecutionRappel): string {
    return STATUT_RAPPEL_LABELS[statut] ?? statut;
  }

  protected statutTone(statut: StatutExecutionRappel): BadgeTone {
    switch (statut) {
      case 'ENVOYE':
        return 'green';
      case 'PROGRAMME':
        return 'teal';
      case 'EN_COURS':
        return 'blue';
      case 'ECHEC':
        return 'red';
      case 'ANNULE':
        return 'neutral';
    }
  }

  protected fournisseurLabel(f: FournisseurCommunication | null): string {
    return f ? (FOURNISSEUR_LABELS[f] ?? f) : '-';
  }

  protected resultatLabel(res: RappelResponse['resultatAppel']): string {
    return res ? (RESULTAT_APPEL_LABELS[res] ?? res) : '';
  }

  protected formatDate(iso: string): string {
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  }
}
