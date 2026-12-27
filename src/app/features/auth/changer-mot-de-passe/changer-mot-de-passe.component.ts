import { Component, computed, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import {
  getDefaultRouteForRole,
  getLoginRouteForRole,
} from '../../../core/models/auth.models';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { FooterComponent } from '../../../shared/layout/footer/footer.component';

const OWASP_PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,128}$/;

function passwordsMatchValidator(group: AbstractControl): ValidationErrors | null {
  const next = group.get('nouveauMotDePasse')?.value;
  const confirm = group.get('confirmationMotDePasse')?.value;
  if (!next || !confirm) {
    return null;
  }
  return next === confirm ? null : { passwordMismatch: true };
}

@Component({
  selector: 'app-changer-mot-de-passe',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, FooterComponent],
  template: `
    <a class="skip-link" href="#main-content">Aller au contenu principal</a>

    <div class="pwd-page">
      <div class="sm-signature-bar" aria-hidden="true"></div>

      <header class="pwd-header">
        <div class="pwd-header__inner">
          <div>
            <h1>
              @if (isMandatory()) {
                Changement de mot de passe obligatoire
              } @else {
                Modifier mon mot de passe
              }
            </h1>
            <p>
              @if (isMandatory()) {
                Pour protéger votre compte, définissez un mot de passe personnel avant d'accéder à SafeMama.
              } @else {
                Après validation, vos autres sessions actives seront fermées par mesure de sécurité.
              }
            </p>
          </div>
        </div>
      </header>

      <main id="main-content" tabindex="-1" class="pwd-main">
        <section class="sm-card pwd-card" aria-label="Formulaire de changement de mot de passe">
          @if (apiError(); as errorText) {
            <div class="sm-alert sm-alert-danger pwd-alert" role="alert">
              <div>
                <strong>Modification refusée</strong>
                <span>{{ errorText }}</span>
              </div>
            </div>
          }

          <form [formGroup]="form" (ngSubmit)="onSubmit()" novalidate>
            <div class="sm-field">
              <label class="sm-label" for="ancienMotDePasse">Mot de passe actuel</label>
              <div class="pwd-wrap">
                <input
                  id="ancienMotDePasse"
                  name="current-password"
                  [type]="showOld() ? 'text' : 'password'"
                  formControlName="ancienMotDePasse"
                  class="sm-input pwd-wrap__input"
                  [class.is-invalid]="isFieldInvalid('ancienMotDePasse')"
                  autocomplete="current-password"
                  enterkeyhint="next"
                  required
                  placeholder="Votre mot de passe actuel"
                  [attr.aria-invalid]="isFieldInvalid('ancienMotDePasse')"
                />
                <button
                  type="button"
                  class="pwd-wrap__toggle"
                  (click)="showOld.set(!showOld())"
                  [attr.aria-pressed]="showOld()"
                  [attr.aria-label]="showOld() ? 'Masquer le mot de passe actuel' : 'Afficher le mot de passe actuel'"
                >
                  {{ showOld() ? 'Masquer' : 'Voir' }}
                </button>
              </div>
              @if (isFieldInvalid('ancienMotDePasse')) {
                <p class="sm-field-error">Veuillez saisir votre mot de passe actuel.</p>
              }
            </div>

            <div class="sm-field">
              <label class="sm-label" for="nouveauMotDePasse">Nouveau mot de passe</label>

              <ul id="pwd-rules" class="pwd-rules" aria-label="Exigences du mot de passe">
                <li [class.is-ok]="hasMinLength()">
                  <span aria-hidden="true">{{ hasMinLength() ? '✓' : '•' }}</span>
                  Entre 8 et 128 caractères
                </li>
                <li [class.is-ok]="hasUpper()">
                  <span aria-hidden="true">{{ hasUpper() ? '✓' : '•' }}</span>
                  Au moins une lettre majuscule (A-Z)
                </li>
                <li [class.is-ok]="hasLower()">
                  <span aria-hidden="true">{{ hasLower() ? '✓' : '•' }}</span>
                  Au moins une lettre minuscule (a-z)
                </li>
                <li [class.is-ok]="hasDigit()">
                  <span aria-hidden="true">{{ hasDigit() ? '✓' : '•' }}</span>
                  Au moins un chiffre (0-9)
                </li>
              </ul>

              <div class="pwd-wrap">
                <input
                  id="nouveauMotDePasse"
                  name="new-password"
                  [type]="showNew() ? 'text' : 'password'"
                  formControlName="nouveauMotDePasse"
                  class="sm-input pwd-wrap__input"
                  [class.is-invalid]="isFieldInvalid('nouveauMotDePasse')"
                  autocomplete="new-password"
                  enterkeyhint="next"
                  required
                  minlength="8"
                  maxlength="128"
                  placeholder="Choisissez un nouveau mot de passe"
                  aria-describedby="pwd-rules"
                  [attr.aria-invalid]="isFieldInvalid('nouveauMotDePasse')"
                />
                <button
                  type="button"
                  class="pwd-wrap__toggle"
                  (click)="showNew.set(!showNew())"
                  [attr.aria-pressed]="showNew()"
                  [attr.aria-label]="showNew() ? 'Masquer le nouveau mot de passe' : 'Afficher le nouveau mot de passe'"
                >
                  {{ showNew() ? 'Masquer' : 'Voir' }}
                </button>
              </div>

              @if (isFieldInvalid('nouveauMotDePasse')) {
                <p class="sm-field-error">
                  Le nouveau mot de passe doit contenir au moins 8 caractères, une majuscule, une minuscule et un chiffre.
                </p>
              }
            </div>

            <div class="sm-field">
              <label class="sm-label" for="confirmationMotDePasse">
                Confirmer le nouveau mot de passe
              </label>
              <input
                id="confirmationMotDePasse"
                name="confirm-new-password"
                [type]="showNew() ? 'text' : 'password'"
                formControlName="confirmationMotDePasse"
                class="sm-input"
                [class.is-invalid]="isConfirmInvalid()"
                autocomplete="new-password"
                enterkeyhint="done"
                required
                placeholder="Saisissez à nouveau le nouveau mot de passe"
                [attr.aria-invalid]="isConfirmInvalid()"
              />

              @if (isConfirmInvalid()) {
                <p class="sm-field-error">
                  Les deux mots de passe ne correspondent pas.
                </p>
              }
            </div>

            <button
              type="submit"
              class="sm-btn sm-btn-teal sm-btn-block"
              [disabled]="submitting()"
            >
              @if (submitting()) {
                <span class="sm-spinner" aria-hidden="true"></span>
                <span>Enregistrement...</span>
              } @else {
                <span>Valider et continuer</span>
              }
            </button>
          </form>

          <div class="pwd-footer-actions">
            @if (isMandatory()) {
              <p class="sm-hint">
                Vous ne pourrez pas accéder à l'application tant que ce changement n'est pas effectué.
              </p>
              <button type="button" class="sm-btn sm-btn-outline sm-btn-sm" (click)="onLogout()">
                Se déconnecter
              </button>
            } @else {
              <a [routerLink]="homeRoute()" class="sm-btn sm-btn-ghost sm-btn-sm">
                ← Retour à mon espace
              </a>
            }
          </div>
        </section>
      </main>

      <app-footer />
    </div>
  `,
  styles: `
    .pwd-page {
      min-height: 100dvh;
      display: flex;
      flex-direction: column;
      background: var(--sm-bg);
    }

    .pwd-header {
      background: var(--sm-teal-dark);
      color: #ffffff;
    }

    .pwd-header__inner {
      max-width: 640px;
      margin: 0 auto;
      padding: 24px 20px;

      h1 {
        margin: 0;
        font-size: 22px;
        font-weight: 800;
      }

      p {
        margin: 6px 0 0;
        color: #CCFBF1;
        font-size: 14px;
      }
    }

    .pwd-main {
      flex: 1;
      width: 100%;
      max-width: 640px;
      margin: 0 auto;
      padding: 28px 20px 40px;

      &:focus {
        outline: none;
      }
    }

    .pwd-card {
      padding: 28px 26px;
    }

    .pwd-alert {
      margin-bottom: 18px;
    }

    .pwd-rules {
      list-style: none;
      margin: 2px 0 8px;
      padding: 10px 14px;
      border-radius: var(--sm-radius-sm);
      background: #F8FAFC;
      border: 1px solid var(--sm-border);
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px 14px;
      font-size: 12px;
      color: var(--sm-muted);

      li {
        display: flex;
        align-items: center;
        gap: 6px;
      }

      li.is-ok {
        color: var(--sm-green-text);
        font-weight: 600;
      }
    }

    .pwd-wrap {
      position: relative;
      display: flex;
      align-items: center;
    }

    .pwd-wrap__input {
      padding-right: 84px;
    }

    .pwd-wrap__toggle {
      position: absolute;
      right: 4px;
      min-width: 64px;
      height: 40px;
      padding: 0 10px;
      border: 0;
      border-radius: 8px;
      background: transparent;
      color: var(--sm-teal-dark);
      font-family: inherit;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;

      &:hover {
        background: var(--sm-teal-50);
      }
    }

    .pwd-footer-actions {
      margin-top: 20px;
      padding-top: 16px;
      border-top: 1px solid var(--sm-border);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
      text-align: center;
    }

    @media (max-width: 560px) {
      .pwd-rules {
        grid-template-columns: 1fr;
      }

      .pwd-card {
        padding: 22px 18px;
      }
    }
  `,
})
export class ChangerMotDePasseComponent {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);

  protected readonly isMandatory = this.authService.mustChangePassword;
  protected readonly homeRoute = computed(() => {
    const role = this.authService.userRole();
    return role ? getDefaultRouteForRole(role) : '/';
  });

  protected readonly showOld = signal(false);
  protected readonly showNew = signal(false);
  protected readonly submitting = signal(false);
  protected readonly submitted = signal(false);
  protected readonly apiError = signal<string | null>(null);
  protected readonly newPasswordValue = signal('');

  protected readonly form = this.fb.nonNullable.group(
    {
      ancienMotDePasse: ['', [Validators.required]],
      nouveauMotDePasse: [
        '',
        [Validators.required, Validators.pattern(OWASP_PASSWORD_REGEX)],
      ],
      confirmationMotDePasse: ['', [Validators.required]],
    },
    { validators: [passwordsMatchValidator] }
  );

  protected readonly hasMinLength = computed(() => {
    const len = this.newPasswordValue().length;
    return len >= 8 && len <= 128;
  });
  protected readonly hasUpper = computed(() => /[A-Z]/.test(this.newPasswordValue()));
  protected readonly hasLower = computed(() => /[a-z]/.test(this.newPasswordValue()));
  protected readonly hasDigit = computed(() => /\d/.test(this.newPasswordValue()));

  constructor() {
    this.form.controls.nouveauMotDePasse.valueChanges.subscribe((value) => {
      this.newPasswordValue.set(value);
    });
  }

  protected isFieldInvalid(
    field: 'ancienMotDePasse' | 'nouveauMotDePasse'
  ): boolean {
    const control = this.form.controls[field];
    return control.invalid && (control.touched || this.submitted());
  }

  protected isConfirmInvalid(): boolean {
    const control = this.form.controls.confirmationMotDePasse;
    const interacted = control.touched || this.submitted();
    return interacted && (control.invalid || this.form.hasError('passwordMismatch'));
  }

  protected onSubmit(): void {
    this.submitted.set(true);
    this.apiError.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { ancienMotDePasse, nouveauMotDePasse } = this.form.getRawValue();
    if (ancienMotDePasse === nouveauMotDePasse) {
      this.apiError.set(
        "Le nouveau mot de passe doit être différent de l'ancien mot de passe."
      );
      return;
    }

    const loginRoute = getLoginRouteForRole(this.authService.userRole());
    this.submitting.set(true);

    this.authService
      .changePassword({ ancienMotDePasse, nouveauMotDePasse })
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => {
          // Le backend incrémente tokenVersion et révoque les anciens JWT.
          this.authService.clearSession();
          this.toastService.success(
            'Mot de passe modifié avec succès. Reconnectez-vous avec votre nouveau mot de passe.',
            'Sécurité mise à jour'
          );
          void this.router.navigateByUrl(loginRoute);
        },
        error: (err: unknown) => {
          const parsed = this.authService.parseError(err);
          this.apiError.set(parsed.message);
        },
      });
  }

  protected onLogout(): void {
    this.authService.logout();
  }
}
