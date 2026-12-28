import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import {
  ROLE_SHORT_LABELS,
  Role,
  UserProfile,
} from '../../../../core/models/auth.models';
import { AuthService } from '../../../../core/services/auth.service';
import { ToastService } from '../../../../core/services/toast.service';
import {
  BadgeTone,
  StatusBadgeComponent,
} from '../../../../shared/components/status-badge/status-badge.component';
import { Csps } from '../../models/admin.models';
import { AdminApiService } from '../../services/admin-api.service';

const OWASP_PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,128}$/;

@Component({
  selector: 'app-admin-comptes',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, StatusBadgeComponent],
  template: `
    <section class="sm-page-header header-row">
      <div>
        <h1>Gestion des comptes</h1>
        <p>Création, modification et désactivation des comptes avec révocation immédiate</p>
      </div>
      <button type="button" class="sm-btn sm-btn-primary" (click)="ouvrirCreation()">
        + Nouveau compte
      </button>
    </section>

    @if (formOpen()) {
      <section class="sm-card form-card" aria-labelledby="compte-form-title">
        <div class="sm-card-header">
          <h2 id="compte-form-title">
            {{ editingUser() ? 'Modifier le compte #' + editingUser()!.id : 'Créer un compte utilisateur' }}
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
              <label class="sm-label" for="c-prenom">Prénom</label>
              <input id="c-prenom" type="text" class="sm-input" formControlName="prenom" required placeholder="Ex. Awa" />
            </div>

            <div class="sm-field">
              <label class="sm-label" for="c-nom">Nom</label>
              <input id="c-nom" type="text" class="sm-input" formControlName="nom" required placeholder="Ex. Traoré" />
            </div>

            <div class="sm-field">
              <label class="sm-label" for="c-tel">Téléphone</label>
              <input id="c-tel" type="text" class="sm-input" formControlName="numeroTelephone" required placeholder="+226 70 12 34 56" />
            </div>

            <div class="sm-field">
              <label class="sm-label" for="c-email">E-mail (optionnel)</label>
              <input id="c-email" type="email" class="sm-input" formControlName="email" placeholder="awa.traore@csps.bf" />
            </div>

            <div class="sm-field">
              <label class="sm-label" for="c-role">Rôle</label>
              <select id="c-role" class="sm-select" formControlName="role">
                <option value="AGENT_SANTE">Agent de santé</option>
                <option value="ASC">ASC</option>
                <option value="PATIENTE">Patiente</option>
                <option value="ADMIN">Administrateur</option>
              </select>
            </div>

            <div class="sm-field">
              <label class="sm-label" for="c-csps">
                CSPS de rattachement {{ isCspsRequired() ? '(obligatoire)' : '(optionnel)' }}
              </label>
              <select id="c-csps" class="sm-select" formControlName="cspsId">
                <option [ngValue]="null">Aucun CSPS</option>
                @for (csps of activeCsps(); track csps.id) {
                  <option [ngValue]="csps.id">{{ csps.nom }} - {{ csps.localite }}</option>
                }
              </select>
            </div>

            <div class="sm-field">
              <label class="sm-label" for="c-fonction">Fonction (optionnel)</label>
              <input id="c-fonction" type="text" class="sm-input" formControlName="fonction" placeholder="Ex. Sage-femme, Médecin" />
            </div>

            <div class="sm-field">
              <label class="sm-label" for="c-village">
                Village / Secteur {{ isVillageRequired() ? '(obligatoire pour ASC)' : '(optionnel)' }}
              </label>
              <input id="c-village" type="text" class="sm-input" formControlName="village" placeholder="Ex. Pissy secteur 17" />
            </div>

            @if (!editingUser()) {
              <div class="sm-field form-grid__full">
                <label class="sm-label" for="c-pwd">Mot de passe initial</label>
                <p id="c-pwd-rules" class="sm-hint">
                  8 caractères minimum avec 1 majuscule, 1 minuscule et 1 chiffre. L'utilisateur devra le changer à sa première connexion.
                </p>
                <input
                  id="c-pwd"
                  type="password"
                  class="sm-input"
                  formControlName="motDePasseInitial"
                  autocomplete="new-password"
                  aria-describedby="c-pwd-rules"
                  placeholder="Ex. SafeMama2026"
                />
              </div>
            }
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
                <span>{{ editingUser() ? 'Mettre à jour' : 'Créer le compte' }}</span>
              }
            </button>
          </div>
        </form>
      </section>
    }

    <section class="sm-card">
      <div class="toolbar">
        <div class="sm-chips" role="group" aria-label="Filtrer par rôle">
          <button type="button" class="sm-chip" [class.active]="filterRole() === null" (click)="changerFiltreRole(null)">
            Tous
          </button>
          <button type="button" class="sm-chip" [class.active]="filterRole() === 'AGENT_SANTE'" (click)="changerFiltreRole('AGENT_SANTE')">
            Agents de santé
          </button>
          <button type="button" class="sm-chip" [class.active]="filterRole() === 'ASC'" (click)="changerFiltreRole('ASC')">
            ASC
          </button>
          <button type="button" class="sm-chip" [class.active]="filterRole() === 'PATIENTE'" (click)="changerFiltreRole('PATIENTE')">
            Patientes
          </button>
          <button type="button" class="sm-chip" [class.active]="filterRole() === 'ADMIN'" (click)="changerFiltreRole('ADMIN')">
            Admins
          </button>
        </div>

        <div class="toolbar-right">
          <select class="sm-select toolbar-select" aria-label="Filtrer par CSPS" [(ngModel)]="filterCspsId" (ngModelChange)="chargerComptes()">
            <option [ngValue]="null">Tous les CSPS</option>
            @for (csps of cspsList(); track csps.id) {
              <option [ngValue]="csps.id">{{ csps.nom }}</option>
            }
          </select>

          <input
            type="search"
            class="sm-input toolbar-search"
            aria-label="Rechercher un compte"
            placeholder="Rechercher nom, téléphone..."
            [ngModel]="searchTerm()"
            (ngModelChange)="searchTerm.set($event)"
          />
        </div>
      </div>

      @if (loading()) {
        <div class="state-row">
          <span class="sm-spinner" aria-hidden="true"></span>
          <span>Chargement des comptes...</span>
        </div>
      } @else if (filteredComptes().length === 0) {
        <p class="empty-msg">Aucun compte ne correspond à ces critères.</p>
      } @else {
        <div class="sm-table-wrap">
          <table class="sm-table">
            <thead>
              <tr>
                <th>Utilisateur</th>
                <th>Contact</th>
                <th>Rôle</th>
                <th>CSPS / Zone</th>
                <th>Statut</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (u of filteredComptes(); track u.id) {
                <tr>
                  <td>
                    <strong>{{ u.prenom }} {{ u.nom }}</strong>
                    @if (u.fonction) {
                      <div class="cell-sub">{{ u.fonction }}</div>
                    }
                  </td>
                  <td>
                    <div>{{ u.numeroTelephone }}</div>
                    @if (u.email) {
                      <div class="cell-sub">{{ u.email }}</div>
                    }
                  </td>
                  <td>
                    <app-status-badge [tone]="roleTone(u.role)">
                      {{ roleLabels[u.role] }}
                    </app-status-badge>
                  </td>
                  <td>
                    <div>{{ u.cspsNom ?? '-' }}</div>
                    @if (u.village) {
                      <div class="cell-sub">{{ u.village }}</div>
                    }
                  </td>
                  <td>
                    <div class="status-cell">
                      <app-status-badge [tone]="u.actif ? 'green' : 'red'" [dot]="true">
                        {{ u.actif ? 'Actif' : 'Désactivé' }}
                      </app-status-badge>
                      @if (u.doitChangerMotDePasse) {
                        <app-status-badge tone="amber">1re connexion</app-status-badge>
                      }
                    </div>
                  </td>
                  <td>
                    <div class="row-actions">
                      <button type="button" class="sm-btn sm-btn-ghost sm-btn-sm" (click)="ouvrirEdition(u)">
                        Modifier
                      </button>
                      @if (u.actif) {
                        <button
                          type="button"
                          class="sm-btn sm-btn-danger sm-btn-sm"
                          [disabled]="isCurrentAdmin(u.id)"
                          (click)="desactiver(u)"
                        >
                          Désactiver
                        </button>
                      } @else {
                        <button type="button" class="sm-btn sm-btn-teal sm-btn-sm" (click)="reactiver(u)">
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

    .form-grid__full {
      grid-column: 1 / -1;
    }

    .form-footer {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      margin-top: 8px;
    }

    .toolbar {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      margin-bottom: 16px;
    }

    .toolbar-right {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
    }

    .toolbar-select {
      width: 210px;
    }

    .toolbar-search {
      width: 230px;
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
    }

    .status-cell {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .row-actions {
      display: flex;
      gap: 8px;
      flex-wrap: nowrap;
    }

    @media (max-width: 760px) {
      .form-grid {
        grid-template-columns: 1fr;
      }
      .toolbar-select,
      .toolbar-search {
        width: 100%;
      }
    }
  `,
})
export class AdminComptesComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly adminApi = inject(AdminApiService);
  private readonly authService = inject(AuthService);
  private readonly toast = inject(ToastService);

  protected readonly roleLabels = ROLE_SHORT_LABELS;
  protected readonly comptes = signal<UserProfile[]>([]);
  protected readonly cspsList = signal<Csps[]>([]);
  protected readonly activeCsps = computed(() => this.cspsList().filter((c) => c.actif));

  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly formOpen = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly editingUser = signal<UserProfile | null>(null);

  protected readonly filterRole = signal<Role | null>(null);
  protected readonly searchTerm = signal('');
  protected filterCspsId: number | null = null;

  protected readonly form = this.fb.group({
    nom: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(100)]),
    prenom: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(100)]),
    numeroTelephone: this.fb.nonNullable.control('', [Validators.required]),
    email: this.fb.nonNullable.control('', [Validators.email, Validators.maxLength(150)]),
    role: this.fb.nonNullable.control<Role>('AGENT_SANTE', [Validators.required]),
    cspsId: this.fb.control<number | null>(null),
    fonction: this.fb.nonNullable.control('', [Validators.maxLength(100)]),
    village: this.fb.nonNullable.control('', [Validators.maxLength(150)]),
    motDePasseInitial: this.fb.nonNullable.control(''),
  });

  protected readonly filteredComptes = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    if (!query) {
      return this.comptes();
    }
    return this.comptes().filter(
      (u) =>
        `${u.prenom} ${u.nom}`.toLowerCase().includes(query) ||
        u.numeroTelephone.toLowerCase().includes(query) ||
        (u.email?.toLowerCase().includes(query) ?? false) ||
        (u.cspsNom?.toLowerCase().includes(query) ?? false)
    );
  });

  ngOnInit(): void {
    this.adminApi.listerCsps(false).subscribe({
      next: (list) => this.cspsList.set(list),
    });
    this.chargerComptes();
  }

  protected chargerComptes(): void {
    this.loading.set(true);
    this.adminApi
      .listerComptes(this.filterRole(), this.filterCspsId)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (list) => this.comptes.set(list),
        error: (err: unknown) => this.toast.error(this.authService.parseError(err).message),
      });
  }

  protected changerFiltreRole(role: Role | null): void {
    this.filterRole.set(role);
    this.chargerComptes();
  }

  protected isCspsRequired(): boolean {
    const role = this.form.controls.role.value;
    return role === 'AGENT_SANTE' || role === 'ASC';
  }

  protected isVillageRequired(): boolean {
    return this.form.controls.role.value === 'ASC';
  }

  protected isCurrentAdmin(userId: number): boolean {
    return this.authService.currentUser()?.id === userId;
  }

  protected ouvrirCreation(): void {
    this.editingUser.set(null);
    this.formError.set(null);
    this.form.controls.role.enable();
    this.form.reset({
      nom: '',
      prenom: '',
      numeroTelephone: '',
      email: '',
      role: 'AGENT_SANTE',
      cspsId: this.activeCsps()[0]?.id ?? null,
      fonction: '',
      village: '',
      motDePasseInitial: '',
    });
    this.formOpen.set(true);
  }

  protected ouvrirEdition(user: UserProfile): void {
    this.editingUser.set(user);
    this.formError.set(null);
    this.form.reset({
      nom: user.nom,
      prenom: user.prenom,
      numeroTelephone: user.numeroTelephone,
      email: user.email ?? '',
      role: user.role,
      cspsId: user.cspsId,
      fonction: user.fonction ?? '',
      village: user.village ?? '',
      motDePasseInitial: '',
    });
    this.form.controls.role.disable();
    this.formOpen.set(true);
  }

  protected fermerFormulaire(): void {
    this.formOpen.set(false);
    this.editingUser.set(null);
    this.formError.set(null);
  }

  protected enregistrer(): void {
    this.formError.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError.set('Veuillez vérifier les champs obligatoires.');
      return;
    }

    const raw = this.form.getRawValue();
    const editing = this.editingUser();

    if (this.isCspsRequired() && raw.cspsId === null) {
      this.formError.set('Un CSPS de rattachement est obligatoire pour ce rôle.');
      return;
    }

    if (this.isVillageRequired() && !raw.village.trim()) {
      this.formError.set('Le village de rattachement est obligatoire pour un ASC.');
      return;
    }

    if (!editing && !OWASP_PASSWORD_REGEX.test(raw.motDePasseInitial)) {
      this.formError.set(
        'Le mot de passe initial doit contenir au moins 8 caractères, 1 majuscule, 1 minuscule et 1 chiffre.'
      );
      return;
    }

    this.saving.set(true);

    const request$ = editing
      ? this.adminApi.modifierCompte(editing.id, {
          nom: raw.nom.trim(),
          prenom: raw.prenom.trim(),
          numeroTelephone: raw.numeroTelephone.trim(),
          email: raw.email.trim() || null,
          fonction: raw.fonction.trim() || null,
          village: raw.village.trim() || null,
          cspsId: raw.cspsId,
        })
      : this.adminApi.creerCompte({
          nom: raw.nom.trim(),
          prenom: raw.prenom.trim(),
          numeroTelephone: raw.numeroTelephone.trim(),
          email: raw.email.trim() || null,
          motDePasseInitial: raw.motDePasseInitial,
          role: raw.role,
          fonction: raw.fonction.trim() || null,
          village: raw.village.trim() || null,
          cspsId: raw.cspsId,
        });

    request$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.toast.success(
          editing ? 'Compte mis à jour avec succès.' : 'Compte créé avec succès.'
        );
        this.fermerFormulaire();
        this.chargerComptes();
      },
      error: (err: unknown) => {
        this.formError.set(this.authService.parseError(err).message);
      },
    });
  }

  protected desactiver(user: UserProfile): void {
    this.adminApi.desactiverCompte(user.id).subscribe({
      next: () => {
        this.toast.success(`Compte de ${user.prenom} ${user.nom} désactivé et sessions révoquées.`);
        this.chargerComptes();
      },
      error: (err: unknown) => this.toast.error(this.authService.parseError(err).message),
    });
  }

  protected reactiver(user: UserProfile): void {
    this.adminApi.reactiverCompte(user.id).subscribe({
      next: () => {
        this.toast.success(`Compte de ${user.prenom} ${user.nom} réactivé.`);
        this.chargerComptes();
      },
      error: (err: unknown) => this.toast.error(this.authService.parseError(err).message),
    });
  }

  protected roleTone(role: Role): BadgeTone {
    switch (role) {
      case 'ADMIN':
        return 'red';
      case 'AGENT_SANTE':
        return 'emerald';
      case 'ASC':
        return 'coral';
      case 'PATIENTE':
        return 'teal';
    }
  }
}
