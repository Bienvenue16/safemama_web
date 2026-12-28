import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { ToastService } from '../../../../core/services/toast.service';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { RegleCalendrier } from '../../models/admin.models';
import { AdminApiService } from '../../services/admin-api.service';

@Component({
  selector: 'app-admin-regles-calendrier',
  standalone: true,
  imports: [ReactiveFormsModule, StatusBadgeComponent],
  template: `
    <section class="sm-page-header">
      <h1>Règles du calendrier CPN</h1>
      <p>Paramétrage versionné des protocoles prénatals et délais de rattrapage</p>
    </section>

    @if (loading()) {
      <div class="sm-card state-row">
        <span class="sm-spinner" aria-hidden="true"></span>
        <span>Chargement du protocole actif...</span>
      </div>
    } @else {
      @if (regleActive(); as active) {
        <section class="sm-card active-card">
          <div class="sm-card-header">
            <div>
              <h2>Protocole actif : Version v{{ active.version }}</h2>
              <p class="sm-hint">
                Publié par {{ active.modifieParNomComplet }} le {{ formatDate(active.createdAt) }}
              </p>
            </div>
            <app-status-badge tone="green" [dot]="true">Version active</app-status-badge>
          </div>

          <div class="summary-grid">
            <div class="summary-item">
              <span>CPN prévues</span>
              <strong>{{ active.nombreCpn }}</strong>
            </div>
            <div class="summary-item">
              <span>CPN clés</span>
              <strong>{{ active.nombreCpnCles }}</strong>
            </div>
            <div class="summary-item">
              <span>Intervalle CPN</span>
              <strong>{{ active.intervalleCpnJours }} j</strong>
            </div>
            <div class="summary-item">
              <span>Intervalle CPN clé</span>
              <strong>{{ active.intervalleCpnCleJours }} j</strong>
            </div>
            <div class="summary-item">
              <span>Rattrapage même mois</span>
              <strong>{{ active.delaiRattrapageMemeMoisJours }} j</strong>
            </div>
            <div class="summary-item">
              <span>Rattrapage hors mois</span>
              <strong>{{ active.delaiRattrapageHorsMoisJours }} j</strong>
            </div>
            <div class="summary-item">
              <span>Seuil alerte retard</span>
              <strong>{{ active.seuilAlerteRetardJours }} j</strong>
            </div>
          </div>

          @if (active.description) {
            <p class="active-note">{{ active.description }}</p>
          }
        </section>
      }

      <section class="sm-card form-card" aria-labelledby="new-version-title">
        <div class="sm-card-header">
          <h2 id="new-version-title">
            Publier une nouvelle version (v{{ (regleActive()?.version ?? 0) + 1 }})
          </h2>
        </div>

        @if (formError(); as err) {
          <div class="sm-alert sm-alert-danger form-alert" role="alert">
            <span>{{ err }}</span>
          </div>
        }

        <form [formGroup]="form" (ngSubmit)="publier()" novalidate>
          <div class="form-grid">
            <div class="sm-field">
              <label class="sm-label" for="r-cpn">Nombre total de CPN</label>
              <input id="r-cpn" type="number" min="1" class="sm-input" formControlName="nombreCpn" required />
            </div>

            <div class="sm-field">
              <label class="sm-label" for="r-cpn-cles">Nombre de CPN clés</label>
              <input id="r-cpn-cles" type="number" min="1" class="sm-input" formControlName="nombreCpnCles" required />
            </div>

            <div class="sm-field">
              <label class="sm-label" for="r-int-cpn">Intervalle CPN standard (jours)</label>
              <input id="r-int-cpn" type="number" min="1" class="sm-input" formControlName="intervalleCpnJours" required />
            </div>

            <div class="sm-field">
              <label class="sm-label" for="r-int-cle">Intervalle CPN clés (jours)</label>
              <input id="r-int-cle" type="number" min="1" class="sm-input" formControlName="intervalleCpnCleJours" required />
            </div>

            <div class="sm-field">
              <label class="sm-label" for="r-rat-meme">Délai rattrapage même mois (jours)</label>
              <input id="r-rat-meme" type="number" min="1" class="sm-input" formControlName="delaiRattrapageMemeMoisJours" required />
            </div>

            <div class="sm-field">
              <label class="sm-label" for="r-rat-hors">Délai rattrapage hors mois (jours)</label>
              <input id="r-rat-hors" type="number" min="1" class="sm-input" formControlName="delaiRattrapageHorsMoisJours" required />
            </div>

            <div class="sm-field">
              <label class="sm-label" for="r-seuil">Seuil alerte retard (jours)</label>
              <input id="r-seuil" type="number" min="1" class="sm-input" formControlName="seuilAlerteRetardJours" required />
            </div>

            <div class="sm-field form-grid__full">
              <label class="sm-label" for="r-desc">Justification de la révision</label>
              <textarea
                id="r-desc"
                class="sm-textarea"
                formControlName="description"
                placeholder="Ex. Alignement directive nationale CPN 2026"
              ></textarea>
            </div>
          </div>

          <div class="form-footer">
            <button type="submit" class="sm-btn sm-btn-primary" [disabled]="saving()">
              @if (saving()) {
                <span class="sm-spinner" aria-hidden="true"></span>
                <span>Publication en cours...</span>
              } @else {
                <span>Enregistrer la nouvelle version</span>
              }
            </button>
          </div>
        </form>
      </section>

      <section class="sm-card">
        <div class="sm-card-header">
          <h2>Historique des versions</h2>
        </div>

        <div class="sm-table-wrap">
          <table class="sm-table">
            <thead>
              <tr>
                <th>Version</th>
                <th>Statut</th>
                <th>CPN / Clés</th>
                <th>Intervalles (j)</th>
                <th>Rattrapages (j)</th>
                <th>Alerte retard</th>
                <th>Auteur &amp; Date</th>
              </tr>
            </thead>
            <tbody>
              @for (item of historique(); track item.id) {
                <tr>
                  <td><strong>v{{ item.version }}</strong></td>
                  <td>
                    <app-status-badge [tone]="item.actif ? 'green' : 'neutral'" [dot]="item.actif">
                      {{ item.actif ? 'Active' : 'Archivée' }}
                    </app-status-badge>
                  </td>
                  <td>{{ item.nombreCpn }} / {{ item.nombreCpnCles }}</td>
                  <td>{{ item.intervalleCpnJours }}j / {{ item.intervalleCpnCleJours }}j</td>
                  <td>{{ item.delaiRattrapageMemeMoisJours }}j / {{ item.delaiRattrapageHorsMoisJours }}j</td>
                  <td>{{ item.seuilAlerteRetardJours }} j</td>
                  <td>
                    <div>{{ item.modifieParNomComplet }}</div>
                    <div class="cell-sub">{{ formatDate(item.createdAt) }}</div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    }
  `,
  styles: `
    .state-row {
      display: flex;
      align-items: center;
      gap: 10px;
      color: var(--sm-muted);
    }

    .active-card,
    .form-card {
      margin-bottom: 18px;
    }

    .summary-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(145px, 1fr));
      gap: 10px;
    }

    .summary-item {
      padding: 12px 14px;
      border-radius: 12px;
      background: var(--sm-emerald-bg);

      span {
        display: block;
        font-size: 12px;
        color: var(--sm-muted);
      }

      strong {
        font-size: 20px;
        color: var(--sm-emerald);
      }
    }

    .active-note {
      margin: 14px 0 0;
      padding: 10px 14px;
      border-radius: 10px;
      background: #F8FAFC;
      border: 1px solid var(--sm-border);
      font-size: 14px;
      color: var(--sm-ink-soft);
    }

    .form-alert {
      margin-bottom: 14px;
    }

    .form-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0 16px;
    }

    .form-grid__full {
      grid-column: 1 / -1;
    }

    .form-footer {
      display: flex;
      justify-content: flex-end;
    }

    .cell-sub {
      font-size: 12px;
      color: var(--sm-muted);
    }

    @media (max-width: 820px) {
      .form-grid {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class AdminReglesCalendrierComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly adminApi = inject(AdminApiService);
  private readonly authService = inject(AuthService);
  private readonly toast = inject(ToastService);

  protected readonly regleActive = signal<RegleCalendrier | null>(null);
  protected readonly historique = signal<RegleCalendrier[]>([]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    nombreCpn: [8, [Validators.required, Validators.min(1)]],
    nombreCpnCles: [4, [Validators.required, Validators.min(1)]],
    intervalleCpnJours: [45, [Validators.required, Validators.min(1)]],
    intervalleCpnCleJours: [75, [Validators.required, Validators.min(1)]],
    delaiRattrapageMemeMoisJours: [7, [Validators.required, Validators.min(1)]],
    delaiRattrapageHorsMoisJours: [14, [Validators.required, Validators.min(1)]],
    seuilAlerteRetardJours: [21, [Validators.required, Validators.min(1)]],
    description: ['', [Validators.maxLength(500)]],
  });

  ngOnInit(): void {
    this.charger();
  }

  protected charger(): void {
    this.loading.set(true);
    this.adminApi
      .listerHistoriqueRegles()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (list) => {
          this.historique.set(list);
          const active = list.find((r) => r.actif) ?? list[0] ?? null;
          this.regleActive.set(active);
          if (active) {
            this.form.reset({
              nombreCpn: active.nombreCpn,
              nombreCpnCles: active.nombreCpnCles,
              intervalleCpnJours: active.intervalleCpnJours,
              intervalleCpnCleJours: active.intervalleCpnCleJours,
              delaiRattrapageMemeMoisJours: active.delaiRattrapageMemeMoisJours,
              delaiRattrapageHorsMoisJours: active.delaiRattrapageHorsMoisJours,
              seuilAlerteRetardJours: active.seuilAlerteRetardJours,
              description: '',
            });
          }
        },
        error: (err: unknown) => this.toast.error(this.authService.parseError(err).message),
      });
  }

  protected publier(): void {
    this.formError.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError.set('Toutes les valeurs numériques doivent être strictement positives.');
      return;
    }

    const val = this.form.getRawValue();
    if (val.nombreCpnCles > val.nombreCpn) {
      this.formError.set('Le nombre de CPN clés ne peut pas dépasser le nombre total de CPN.');
      return;
    }

    this.saving.set(true);
    this.adminApi
      .mettreAJourRegles({
        ...val,
        description: val.description.trim() || null,
      })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (created) => {
          this.toast.success(`Version v${created.version} enregistrée et activée.`);
          this.charger();
        },
        error: (err: unknown) => {
          this.formError.set(this.authService.parseError(err).message);
        },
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
