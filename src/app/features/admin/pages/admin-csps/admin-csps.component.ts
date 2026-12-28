import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { ToastService } from '../../../../core/services/toast.service';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { Csps } from '../../models/admin.models';
import { AdminApiService } from '../../services/admin-api.service';

@Component({
  selector: 'app-admin-csps',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, StatusBadgeComponent],
  template: `
    <section class="sm-page-header header-row">
      <div>
        <h1>Centres de santé (CSPS)</h1>
        <p>Référentiel des CSPS rattachés à la plateforme sans suppression d'historique</p>
      </div>
      <button type="button" class="sm-btn sm-btn-primary" (click)="ouvrirCreation()">
        + Nouveau CSPS
      </button>
    </section>

    @if (formOpen()) {
      <section class="sm-card form-card" aria-labelledby="csps-form-title">
        <div class="sm-card-header">
          <h2 id="csps-form-title">
            {{ editingCsps() ? 'Modifier le CSPS #' + editingCsps()!.id : 'Ajouter un CSPS' }}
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
            <div class="sm-field">
              <label class="sm-label" for="csps-nom">Nom du CSPS</label>
              <input id="csps-nom" type="text" class="sm-input" formControlName="nom" required placeholder="Ex. CSPS de Pissy" />
            </div>
            <div class="sm-field">
              <label class="sm-label" for="csps-loc">Localité / District</label>
              <input id="csps-loc" type="text" class="sm-input" formControlName="localite" required placeholder="Ex. Ouagadougou" />
            </div>
          </div>

          <div class="form-footer">
            <button type="button" class="sm-btn sm-btn-ghost sm-btn-sm" (click)="fermerFormulaire()">
              Annuler
            </button>
            <button type="submit" class="sm-btn sm-btn-primary sm-btn-sm" [disabled]="saving()">
              @if (saving()) {
                <span class="sm-spinner" aria-hidden="true"></span>
                <span>Enregistrement...</span>
              } @else {
                <span>{{ editingCsps() ? 'Mettre à jour' : 'Créer le CSPS' }}</span>
              }
            </button>
          </div>
        </form>
      </section>
    }

    <section class="sm-card">
      <div class="toolbar">
        <label class="toggle-check">
          <input type="checkbox" [(ngModel)]="actifsUniquement" (ngModelChange)="charger()" />
          <span>Afficher uniquement les CSPS actifs</span>
        </label>

        <input
          type="search"
          class="sm-input toolbar-search"
          aria-label="Rechercher un CSPS"
          placeholder="Rechercher nom ou localité..."
          [ngModel]="searchTerm()"
          (ngModelChange)="searchTerm.set($event)"
        />
      </div>

      @if (loading()) {
        <div class="state-row">
          <span class="sm-spinner" aria-hidden="true"></span>
          <span>Chargement des CSPS...</span>
        </div>
      } @else if (filteredCsps().length === 0) {
        <p class="empty-msg">Aucun centre de santé enregistré.</p>
      } @else {
        <div class="sm-table-wrap">
          <table class="sm-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nom du CSPS</th>
                <th>Localité</th>
                <th>Statut</th>
                <th>Créé le</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (c of filteredCsps(); track c.id) {
                <tr>
                  <td>#{{ c.id }}</td>
                  <td><strong>{{ c.nom }}</strong></td>
                  <td>{{ c.localite }}</td>
                  <td>
                    <app-status-badge [tone]="c.actif ? 'green' : 'neutral'" [dot]="true">
                      {{ c.actif ? 'Actif' : 'Désactivé' }}
                    </app-status-badge>
                  </td>
                  <td>{{ formatDate(c.createdAt) }}</td>
                  <td>
                    <div class="row-actions">
                      <button type="button" class="sm-btn sm-btn-ghost sm-btn-sm" (click)="ouvrirEdition(c)">
                        Modifier
                      </button>
                      @if (c.actif) {
                        <button type="button" class="sm-btn sm-btn-danger sm-btn-sm" (click)="desactiver(c)">
                          Désactiver
                        </button>
                      } @else {
                        <button type="button" class="sm-btn sm-btn-teal sm-btn-sm" (click)="reactiver(c)">
                          Réactiver
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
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

    .form-footer {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }

    .toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 16px;
    }

    .toggle-check {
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

    .toolbar-search {
      width: 260px;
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

    .row-actions {
      display: flex;
      gap: 8px;
    }

    @media (max-width: 700px) {
      .form-grid {
        grid-template-columns: 1fr;
      }
      .toolbar-search {
        width: 100%;
      }
    }
  `,
})
export class AdminCspsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly adminApi = inject(AdminApiService);
  private readonly authService = inject(AuthService);
  private readonly toast = inject(ToastService);

  protected readonly cspsList = signal<Csps[]>([]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly formOpen = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly editingCsps = signal<Csps | null>(null);

  protected actifsUniquement = false;
  protected readonly searchTerm = signal('');

  protected readonly form = this.fb.nonNullable.group({
    nom: ['', [Validators.required, Validators.maxLength(150)]],
    localite: ['', [Validators.required, Validators.maxLength(150)]],
  });

  protected readonly filteredCsps = computed(() => {
    const q = this.searchTerm().trim().toLowerCase();
    if (!q) {
      return this.cspsList();
    }
    return this.cspsList().filter(
      (c) => c.nom.toLowerCase().includes(q) || c.localite.toLowerCase().includes(q)
    );
  });

  ngOnInit(): void {
    this.charger();
  }

  protected charger(): void {
    this.loading.set(true);
    this.adminApi
      .listerCsps(this.actifsUniquement)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (list) => this.cspsList.set(list),
        error: (err: unknown) => this.toast.error(this.authService.parseError(err).message),
      });
  }

  protected ouvrirCreation(): void {
    this.editingCsps.set(null);
    this.formError.set(null);
    this.form.reset({ nom: '', localite: '' });
    this.formOpen.set(true);
  }

  protected ouvrirEdition(csps: Csps): void {
    this.editingCsps.set(csps);
    this.formError.set(null);
    this.form.reset({ nom: csps.nom, localite: csps.localite });
    this.formOpen.set(true);
  }

  protected fermerFormulaire(): void {
    this.formOpen.set(false);
    this.editingCsps.set(null);
    this.formError.set(null);
  }

  protected enregistrer(): void {
    this.formError.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError.set('Le nom et la localité du CSPS sont obligatoires.');
      return;
    }

    const payload = {
      nom: this.form.controls.nom.value.trim(),
      localite: this.form.controls.localite.value.trim(),
    };
    const editing = this.editingCsps();
    this.saving.set(true);

    const request$ = editing
      ? this.adminApi.modifierCsps(editing.id, payload)
      : this.adminApi.creerCsps(payload);

    request$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.toast.success(editing ? 'CSPS modifié avec succès.' : 'CSPS créé avec succès.');
        this.fermerFormulaire();
        this.charger();
      },
      error: (err: unknown) => {
        this.formError.set(this.authService.parseError(err).message);
      },
    });
  }

  protected desactiver(csps: Csps): void {
    this.adminApi.desactiverCsps(csps.id).subscribe({
      next: () => {
        this.toast.success(`${csps.nom} désactivé (historique conservé).`);
        this.charger();
      },
      error: (err: unknown) => this.toast.error(this.authService.parseError(err).message),
    });
  }

  protected reactiver(csps: Csps): void {
    this.adminApi.reactiverCsps(csps.id).subscribe({
      next: () => {
        this.toast.success(`${csps.nom} réactivé.`);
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
