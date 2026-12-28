import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { ToastService } from '../../../../core/services/toast.service';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import {
  CATEGORIES_CONSEILS,
  MessageEducatif,
} from '../../models/admin.models';
import { AdminApiService } from '../../services/admin-api.service';

type StatutFilter = 'TOUS' | 'BROUILLON' | 'PUBLIE';

@Component({
  selector: 'app-admin-moderation',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, StatusBadgeComponent],
  template: `
    <section class="sm-page-header header-row">
      <div>
        <h1>Modération des conseils éducatifs</h1>
        <p>Publication, dépublication et suppression des contenus du RAG</p>
      </div>
      <button type="button" class="sm-btn sm-btn-primary" (click)="ouvrirCreation()">
        + Nouveau conseil
      </button>
    </section>

    <section class="stats-strip">
      <div class="mini-stat">
        <span>Total conseils</span>
        <strong>{{ conseils().length }}</strong>
      </div>
      <div class="mini-stat mini-stat--green">
        <span>Publiés dans le RAG</span>
        <strong>{{ totalPublies() }}</strong>
      </div>
      <div class="mini-stat mini-stat--amber">
        <span>Brouillons à modérer</span>
        <strong>{{ totalBrouillons() }}</strong>
      </div>
    </section>

    @if (formOpen()) {
      <section class="sm-card form-card" aria-labelledby="mod-form-title">
        <div class="sm-card-header">
          <h2 id="mod-form-title">
            {{ editingItem() ? 'Modifier le conseil' : 'Créer un conseil éducatif' }}
          </h2>
          <button type="button" class="sm-btn sm-btn-ghost sm-btn-sm" (click)="fermerFormulaire()">
            Fermer
          </button>
        </div>

        @if (formError(); as err) {
          <div class="sm-alert sm-alert-danger form-alert" role="alert">
            <span>{{ err }}</span>
          </div>
        }

        <form [formGroup]="form" (ngSubmit)="enregistrer()" novalidate>
          <div class="form-grid">
            <div class="sm-field form-grid__full">
              <label class="sm-label" for="m-titre">Titre</label>
              <input id="m-titre" type="text" class="sm-input" formControlName="titre" required placeholder="Ex. Bien manger pendant la grossesse" />
            </div>

            <div class="sm-field">
              <label class="sm-label" for="m-cat">Catégorie</label>
              <select id="m-cat" class="sm-select" formControlName="categorie">
                @for (cat of categories; track cat) {
                  <option [value]="cat">{{ cat }}</option>
                }
              </select>
            </div>

            <div class="sm-field">
              <label class="sm-label" for="m-src">Source validée</label>
              <input id="m-src" type="text" class="sm-input" formControlName="referenceSource" required placeholder="Ex. Guide OMS 2024" />
            </div>

            <div class="sm-field form-grid__full">
              <label class="sm-label" for="m-contenu">Contenu éducatif</label>
              <textarea id="m-contenu" class="sm-textarea" rows="5" formControlName="contenu" required placeholder="Rédigez le conseil en français clair..."></textarea>
            </div>
          </div>

          <div class="form-bottom">
            <label class="check-label">
              <input type="checkbox" formControlName="publie" />
              <span>Publier immédiatement pour les patientes et ASC</span>
            </label>

            <div class="form-actions">
              <button type="button" class="sm-btn sm-btn-ghost sm-btn-sm" (click)="fermerFormulaire()">
                Annuler
              </button>
              <button type="submit" class="sm-btn sm-btn-primary sm-btn-sm" [disabled]="saving()">
                @if (saving()) {
                  <span class="sm-spinner" aria-hidden="true"></span>
                  <span>Enregistrement...</span>
                } @else {
                  <span>Enregistrer</span>
                }
              </button>
            </div>
          </div>
        </form>
      </section>
    }

    <section class="sm-card">
      <div class="toolbar">
        <div class="sm-chips" role="group" aria-label="Filtrer par statut">
          <button type="button" class="sm-chip" [class.active]="filterStatut() === 'TOUS'" (click)="filterStatut.set('TOUS')">
            Tous
          </button>
          <button type="button" class="sm-chip" [class.active]="filterStatut() === 'BROUILLON'" (click)="filterStatut.set('BROUILLON')">
            Brouillons
          </button>
          <button type="button" class="sm-chip" [class.active]="filterStatut() === 'PUBLIE'" (click)="filterStatut.set('PUBLIE')">
            Publiés
          </button>
        </div>

        <select class="sm-select cat-select" aria-label="Filtrer par catégorie" [ngModel]="filterCategorie()" (ngModelChange)="filterCategorie.set($event)">
          <option value="">Toutes catégories</option>
          @for (cat of categories; track cat) {
            <option [value]="cat">{{ cat }}</option>
          }
        </select>
      </div>

      @if (loading()) {
        <div class="state-row">
          <span class="sm-spinner" aria-hidden="true"></span>
          <span>Chargement des conseils éducatifs...</span>
        </div>
      } @else if (endpointUnavailable()) {
        <div class="sm-alert sm-alert-warning">
          <div>
            <strong>Route backend /api/v1/conseils-educatifs non encore exposée</strong>
            <span>
              Le contrôleur MessageEducatifController doit être déplacé dans le package safemama.chatbot côté backend pour activer la modération en direct.
            </span>
          </div>
        </div>
      } @else if (filteredConseils().length === 0) {
        <p class="empty-msg">Aucun conseil éducatif pour ce filtre.</p>
      } @else {
        <div class="conseil-list">
          @for (item of filteredConseils(); track item.id) {
            <article class="conseil-card">
              <div class="conseil-head">
                <div class="conseil-badges">
                  <app-status-badge [tone]="item.publie ? 'green' : 'neutral'" [dot]="true">
                    {{ item.publie ? 'Publié' : 'Brouillon' }}
                  </app-status-badge>
                  <app-status-badge tone="teal">{{ item.categorie }}</app-status-badge>
                  @if (item.referenceSource) {
                    <app-status-badge tone="emerald">{{ item.referenceSource }}</app-status-badge>
                  }
                </div>

                @if (item.datePublication) {
                  <span class="conseil-date">Publié le {{ formatDate(item.datePublication) }}</span>
                }
              </div>

              <h3>{{ item.titre }}</h3>
              <p class="conseil-excerpt">{{ item.contenu }}</p>

              <div class="conseil-actions">
                @if (item.publie) {
                  <button type="button" class="sm-btn sm-btn-outline sm-btn-sm" (click)="basculerPublication(item)">
                    Dépublier
                  </button>
                } @else {
                  <button type="button" class="sm-btn sm-btn-primary sm-btn-sm" (click)="basculerPublication(item)">
                    Publier
                  </button>
                }

                <button type="button" class="sm-btn sm-btn-ghost sm-btn-sm" (click)="ouvrirEdition(item)">
                  Modifier
                </button>

                @if (confirmDeleteId() === item.id) {
                  <button type="button" class="sm-btn sm-btn-danger sm-btn-sm" (click)="supprimer(item)">
                    Confirmer la suppression
                  </button>
                  <button type="button" class="sm-btn sm-btn-ghost sm-btn-sm" (click)="confirmDeleteId.set(null)">
                    Annuler
                  </button>
                } @else {
                  <button type="button" class="sm-btn sm-btn-danger sm-btn-sm" (click)="confirmDeleteId.set(item.id)">
                    Supprimer
                  </button>
                }
              </div>
            </article>
          }
        </div>
      }
    </section>
  `,
  styles: `
    .header-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      flex-wrap: wrap;
      gap: 14px;
    }

    .stats-strip {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px;
      margin-bottom: 18px;
    }

    .mini-stat {
      padding: 16px 18px;
      border-radius: 14px;
      background: #ffffff;
      border: 1px solid var(--sm-border);

      span {
        display: block;
        font-size: 13px;
        color: var(--sm-muted);
      }

      strong {
        font-size: 26px;
        color: var(--sm-ink);
      }
    }

    .mini-stat--green strong {
      color: var(--sm-green-text);
    }

    .mini-stat--amber strong {
      color: var(--sm-amber-text);
    }

    .form-card {
      margin-bottom: 18px;
    }

    .form-alert {
      margin-bottom: 14px;
    }

    .form-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0 16px;
    }

    .form-grid__full {
      grid-column: 1 / -1;
    }

    .form-bottom {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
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

    .form-actions {
      display: flex;
      gap: 8px;
    }

    .toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 18px;
    }

    .cat-select {
      width: 210px;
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

    .conseil-list {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .conseil-card {
      padding: 18px 20px;
      border-radius: 14px;
      border: 1px solid var(--sm-border);
      background: #FCFEFD;

      h3 {
        margin: 10px 0 6px;
        font-size: 17px;
        color: var(--sm-emerald);
      }
    }

    .conseil-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }

    .conseil-badges {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .conseil-date {
      font-size: 12px;
      color: var(--sm-muted);
    }

    .conseil-excerpt {
      margin: 0 0 14px;
      font-size: 14px;
      color: var(--sm-ink-soft);
      white-space: pre-line;
    }

    .conseil-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    @media (max-width: 720px) {
      .stats-strip,
      .form-grid {
        grid-template-columns: 1fr;
      }
      .cat-select {
        width: 100%;
      }
    }
  `,
})
export class AdminModerationComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly adminApi = inject(AdminApiService);
  private readonly authService = inject(AuthService);
  private readonly toast = inject(ToastService);

  protected readonly categories = CATEGORIES_CONSEILS;
  protected readonly conseils = signal<MessageEducatif[]>([]);
  protected readonly loading = signal(false);
  protected readonly endpointUnavailable = signal(false);
  protected readonly saving = signal(false);
  protected readonly formOpen = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly editingItem = signal<MessageEducatif | null>(null);
  protected readonly confirmDeleteId = signal<string | null>(null);

  protected readonly filterStatut = signal<StatutFilter>('TOUS');
  protected readonly filterCategorie = signal('');

  protected readonly totalPublies = computed(
    () => this.conseils().filter((c) => c.publie).length
  );
  protected readonly totalBrouillons = computed(
    () => this.conseils().filter((c) => !c.publie).length
  );

  protected readonly filteredConseils = computed(() => {
    const statut = this.filterStatut();
    const cat = this.filterCategorie();
    return this.conseils().filter((c) => {
      if (statut === 'PUBLIE' && !c.publie) return false;
      if (statut === 'BROUILLON' && c.publie) return false;
      if (cat && c.categorie.toLowerCase() !== cat.toLowerCase()) return false;
      return true;
    });
  });

  protected readonly form = this.fb.nonNullable.group({
    titre: ['', [Validators.required]],
    categorie: ['Grossesse', [Validators.required]],
    referenceSource: ['Guide OMS 2024', [Validators.required]],
    contenu: ['', [Validators.required]],
    publie: [false],
  });

  ngOnInit(): void {
    this.charger();
  }

  protected charger(): void {
    this.loading.set(true);
    this.endpointUnavailable.set(false);
    this.adminApi
      .listerConseils()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (items) => this.conseils.set(items),
        error: (err: unknown) => {
          const parsed = this.authService.parseError(err);
          if (parsed.status === 404) {
            this.endpointUnavailable.set(true);
            return;
          }
          this.toast.error(parsed.message);
        },
      });
  }

  protected ouvrirCreation(): void {
    this.editingItem.set(null);
    this.formError.set(null);
    this.form.reset({
      titre: '',
      categorie: 'Grossesse',
      referenceSource: 'Guide OMS 2024',
      contenu: '',
      publie: false,
    });
    this.formOpen.set(true);
  }

  protected ouvrirEdition(item: MessageEducatif): void {
    this.editingItem.set(item);
    this.formError.set(null);
    this.form.reset({
      titre: item.titre,
      categorie: item.categorie || 'Grossesse',
      referenceSource: item.referenceSource ?? 'Guide OMS 2024',
      contenu: item.contenu,
      publie: item.publie,
    });
    this.formOpen.set(true);
  }

  protected fermerFormulaire(): void {
    this.formOpen.set(false);
    this.editingItem.set(null);
    this.formError.set(null);
  }

  protected enregistrer(): void {
    this.formError.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError.set('Veuillez remplir le titre, la source et le contenu.');
      return;
    }

    const raw = this.form.getRawValue();
    const editing = this.editingItem();
    this.saving.set(true);

    const payload = {
      titre: raw.titre.trim(),
      categorie: raw.categorie,
      referenceSource: raw.referenceSource.trim(),
      contenu: raw.contenu.trim(),
      publie: raw.publie,
    };

    const request$ = editing
      ? this.adminApi.mettreAJourConseil(editing.id, payload)
      : this.adminApi.creerConseil(payload);

    request$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.toast.success(editing ? 'Conseil mis à jour.' : 'Conseil enregistré.');
        this.fermerFormulaire();
        this.charger();
      },
      error: (err: unknown) => {
        this.formError.set(this.authService.parseError(err).message);
      },
    });
  }

  protected basculerPublication(item: MessageEducatif): void {
    const nextState = !item.publie;
    this.adminApi
      .mettreAJourConseil(item.id, {
        titre: item.titre,
        contenu: item.contenu,
        categorie: item.categorie,
        referenceSource: item.referenceSource ?? 'Guide OMS 2024',
        publie: nextState,
      })
      .subscribe({
        next: () => {
          this.toast.success(
            nextState ? 'Conseil publié dans le RAG.' : 'Conseil repassé en brouillon.'
          );
          this.charger();
        },
        error: (err: unknown) => this.toast.error(this.authService.parseError(err).message),
      });
  }

  protected supprimer(item: MessageEducatif): void {
    this.adminApi.supprimerConseil(item.id).subscribe({
      next: () => {
        this.confirmDeleteId.set(null);
        this.toast.success('Conseil supprimé définitivement.');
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
    }).format(new Date(iso));
  }
}
