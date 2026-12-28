import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { ToastService } from '../../../../core/services/toast.service';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import {
  RendezVousAsc,
  STATUT_VISITE_LABELS,
  StatutVisiteAsc,
} from '../../models/asc.models';
import { AscApiService } from '../../services/asc-api.service';

@Component({
  selector: 'app-asc-accueil',
  standalone: true,
  imports: [FormsModule, RouterLink, StatusBadgeComponent],
  template: `
    <section class="asc-hero">
      <div>
        <h1>Bonjour, {{ authService.fullName() }}</h1>
        <p>
          Relances communautaires
          @if (authService.currentUser()?.village; as village) {
            · {{ village }}
          }
          @if (authService.currentUser()?.cspsNom; as csps) {
            · {{ csps }}
          }
        </p>
      </div>
      <a routerLink="/asc/conseils" class="sm-btn sm-btn-teal sm-btn-sm">
        Consulter les conseils validés
      </a>
    </section>

    <section class="kpi-strip" aria-label="Synthèse ASC">
      <article class="asc-kpi">
        <span>Patientes non jointes à relancer</span>
        <strong>{{ nonJointes().length }}</strong>
      </article>
      <article class="asc-kpi asc-kpi--amber">
        <span>Priorités immunité / retard</span>
        <strong>{{ prioritesCount() }}</strong>
      </article>
      <article class="asc-kpi asc-kpi--teal">
        <span>Conseils validés disponibles</span>
        <strong>{{ conseilsCount() }}</strong>
      </article>
    </section>

    <section class="sm-card">
      <div class="sm-card-header">
        <div>
          <h2>Patientes à relancer sur le terrain</h2>
          <p class="sm-hint">
            Enregistrez votre bilan de visite à domicile pour informer le CSPS.
          </p>
        </div>

        <div class="header-actions">
          <div class="sm-chips" role="group" aria-label="Filtrer par transmission">
            <button type="button" class="sm-chip" [class.active]="filterTransmis() === 'TOUS'" (click)="filterTransmis.set('TOUS')">
              Tous ({{ nonJointes().length }})
            </button>
            <button type="button" class="sm-chip" [class.active]="filterTransmis() === 'NON_TRANSMIS'" (click)="filterTransmis.set('NON_TRANSMIS')">
              Non transmis
            </button>
            <button type="button" class="sm-chip" [class.active]="filterTransmis() === 'TRANSMIS'" (click)="filterTransmis.set('TRANSMIS')">
              Déjà transmis
            </button>
          </div>

          <button type="button" class="sm-btn sm-btn-ghost sm-btn-sm" (click)="charger()">
            Actualiser
          </button>
        </div>
      </div>

      @if (!cspsId()) {
        <div class="sm-alert sm-alert-warning">
          <span>
            Aucun CSPS n'est encore rattaché à votre compte. Contactez votre administrateur.
          </span>
        </div>
      } @else if (loading()) {
        <div class="state-row">
          <span class="sm-spinner" aria-hidden="true"></span>
          <span>Chargement des relances terrain...</span>
        </div>
      } @else if (filteredNonJointes().length === 0) {
        <div class="sm-alert sm-alert-success">
          <div>
            <strong>Aucune patiente en attente pour ce filtre</strong>
            <span>Toutes les patientes correspondantes dans votre CSPS ont déjà été traitées.</span>
          </div>
        </div>
      } @else {
        <div class="relance-list">
          @for (rdv of filteredNonJointes(); track rdv.id) {
            <article class="relance-card" [class.relance-card--urgent]="rdv.alerteImmunite">
              <div class="relance-head">
                <div class="relance-badges">
                  <app-status-badge [tone]="rdv.alerteImmunite ? 'red' : 'amber'" [dot]="true">
                    {{ rdv.alerteImmunite ? 'Prioritaire' : 'Non jointe' }}
                  </app-status-badge>
                  <app-status-badge tone="teal">
                    {{ rdv.typeRendezVous }}
                    @if (rdv.typeVaccin) {
                      · {{ rdv.typeVaccin }}
                    }
                  </app-status-badge>
                  @if (rdv.transmisAsc) {
                    <app-status-badge tone="emerald">Transmis ASC</app-status-badge>
                  }
                </div>
                <span class="rdv-id">RDV #{{ rdv.id }}</span>
              </div>

              <div class="relance-meta">
                <div>
                  <strong>Patiente #{{ rdv.patienteId }}</strong>
                  <span>Date prévue : {{ formatDate(rdv.dateHeurePrevue) }}</span>
                </div>
                @if (rdv.dateRattrapageProposee) {
                  <span class="rattrapage">
                    Rattrapage proposé : {{ formatDate(rdv.dateRattrapageProposee) }}
                  </span>
                }
              </div>

              @if (activeBilanRdvId() === rdv.id) {
                <div class="bilan-box">
                  <div class="sm-field">
                    <label class="sm-label" [attr.for]="'st-' + rdv.id">Résultat de la visite</label>
                    <select [id]="'st-' + rdv.id" class="sm-select" [(ngModel)]="bilanStatut">
                      <option value="INFORMEE_DOMICILE">{{ statutLabels.INFORMEE_DOMICILE }}</option>
                      <option value="INTROUVABLE">{{ statutLabels.INTROUVABLE }}</option>
                      <option value="EN_ATTENTE">{{ statutLabels.EN_ATTENTE }}</option>
                    </select>
                  </div>

                  <div class="sm-field">
                    <label class="sm-label" [attr.for]="'obs-' + rdv.id">Observations terrain</label>
                    <textarea
                      [id]="'obs-' + rdv.id"
                      class="sm-textarea"
                      rows="2"
                      [(ngModel)]="bilanObservations"
                      placeholder="Ex. Patiente rencontrée au domicile, a confirmé sa venue demain matin."
                    ></textarea>
                  </div>

                  <div class="bilan-actions">
                    <button type="button" class="sm-btn sm-btn-ghost sm-btn-sm" (click)="fermerBilan()">
                      Annuler
                    </button>
                    <button
                      type="button"
                      class="sm-btn sm-btn-primary sm-btn-sm"
                      [disabled]="savingBilan()"
                      (click)="soumettreBilan(rdv.id)"
                    >
                      @if (savingBilan()) {
                        <span class="sm-spinner" aria-hidden="true"></span>
                        <span>Envoi...</span>
                      } @else {
                        <span>Enregistrer le bilan</span>
                      }
                    </button>
                  </div>
                </div>
              } @else {
                <div class="relance-actions">
                  <button type="button" class="sm-btn sm-btn-teal sm-btn-sm" (click)="ouvrirBilan(rdv.id)">
                    Enregistrer un bilan de visite
                  </button>
                </div>
              }
            </article>
          }
        </div>
      }
    </section>

    <section class="sm-alert sm-alert-info info-card">
      <div>
        <strong>Besoin d'un guide éducatif pendant votre visite ?</strong>
        <span>
          Consultez la bibliothèque des conseils validés par les médecins (allaitement, grossesse, nutrition, vaccination PEV).
        </span>
      </div>
      <a routerLink="/asc/conseils" class="sm-btn sm-btn-outline-teal sm-btn-sm">
        Ouvrir les conseils
      </a>
    </section>
  `,
  styles: `
    .asc-hero {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 14px;
      margin-bottom: 18px;

      h1 {
        margin: 0;
        font-size: clamp(22px, 2.5vw, 28px);
        color: var(--sm-emerald);
      }

      p {
        margin: 4px 0 0;
        color: var(--sm-muted);
        font-size: 14px;
      }
    }

    .kpi-strip {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px;
      margin-bottom: 18px;
    }

    .asc-kpi {
      padding: 16px 18px;
      border-radius: 14px;
      background: #ffffff;
      border: 1px solid var(--sm-border);
      box-shadow: var(--sm-shadow-xs);

      span {
        display: block;
        font-size: 13px;
        color: var(--sm-muted);
      }

      strong {
        display: block;
        margin-top: 4px;
        font-size: 26px;
        color: var(--sm-ink);
      }
    }

    .asc-kpi--amber strong { color: var(--sm-amber-text); }
    .asc-kpi--teal strong { color: var(--sm-teal-dark); }

    .state-row {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 18px 0;
      color: var(--sm-muted);
    }

    .header-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px;
    }

    .relance-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .relance-card {
      padding: 16px 18px;
      border-radius: 14px;
      border: 1px solid var(--sm-border);
      background: #FCFEFD;
    }

    .relance-card--urgent {
      border-color: #FECACA;
      background: #FFFDFD;
    }

    .relance-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 10px;
    }

    .relance-badges {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .rdv-id {
      font-size: 12px;
      font-weight: 700;
      color: var(--sm-muted);
    }

    .relance-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 12px;

      strong {
        display: block;
        color: var(--sm-ink);
        font-size: 15px;
      }

      span {
        font-size: 13px;
        color: var(--sm-muted);
      }
    }

    .rattrapage {
      font-weight: 600;
      color: var(--sm-teal-dark) !important;
    }

    .relance-actions {
      display: flex;
      justify-content: flex-end;
    }

    .bilan-box {
      margin-top: 12px;
      padding-top: 12px;
      border-top: 1px solid var(--sm-border);
    }

    .bilan-actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
    }

    .info-card {
      margin-top: 18px;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
    }

    @media (max-width: 720px) {
      .kpi-strip {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class AscAccueilComponent implements OnInit {
  private readonly ascApi = inject(AscApiService);
  protected readonly authService = inject(AuthService);
  private readonly toast = inject(ToastService);

  protected readonly statutLabels = STATUT_VISITE_LABELS;
  protected readonly cspsId = computed(() => this.authService.currentUser()?.cspsId ?? null);

  protected readonly nonJointes = signal<RendezVousAsc[]>([]);
  protected readonly filterTransmis = signal<'TOUS' | 'NON_TRANSMIS' | 'TRANSMIS'>('TOUS');
  protected readonly conseilsCount = signal(0);
  protected readonly loading = signal(false);

  protected readonly filteredNonJointes = computed(() => {
    const mode = this.filterTransmis();
    return this.nonJointes().filter((r) => {
      if (mode === 'NON_TRANSMIS') return !r.transmisAsc;
      if (mode === 'TRANSMIS') return r.transmisAsc;
      return true;
    });
  });

  protected readonly activeBilanRdvId = signal<number | null>(null);
  protected readonly savingBilan = signal(false);
  protected bilanStatut: StatutVisiteAsc = 'INFORMEE_DOMICILE';
  protected bilanObservations = '';

  protected readonly prioritesCount = computed(
    () => this.nonJointes().filter((r) => r.alerteImmunite).length
  );

  ngOnInit(): void {
    this.charger();
    this.ascApi.listerConseilsPublies().subscribe({
      next: (list) => this.conseilsCount.set(list.length),
    });
  }

  protected charger(): void {
    const id = this.cspsId();
    if (!id) {
      return;
    }
    this.loading.set(true);
    this.ascApi
      .listerNonJointes(id)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (list) => this.nonJointes.set(list),
        error: (err: unknown) => this.toast.error(this.authService.parseError(err).message),
      });
  }

  protected ouvrirBilan(rdvId: number): void {
    this.activeBilanRdvId.set(rdvId);
    this.bilanStatut = 'INFORMEE_DOMICILE';
    this.bilanObservations = '';
  }

  protected fermerBilan(): void {
    this.activeBilanRdvId.set(null);
  }

  protected soumettreBilan(rdvId: number): void {
    const ascId = this.authService.currentUser()?.id ?? null;
    this.savingBilan.set(true);

    this.ascApi
      .enregistrerBilan(rdvId, {
        ascId,
        statutVisite: this.bilanStatut,
        observations: this.bilanObservations.trim(),
      })
      .pipe(finalize(() => this.savingBilan.set(false)))
      .subscribe({
        next: () => {
          this.toast.success('Bilan de visite enregistré pour le CSPS.');
          this.fermerBilan();
          this.charger();
        },
        error: (err: unknown) => this.toast.error(this.authService.parseError(err).message),
      });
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
