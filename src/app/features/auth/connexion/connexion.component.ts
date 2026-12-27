import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Role, getDefaultRouteForRole } from '../../../core/models/auth.models';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { FooterComponent } from '../../../shared/layout/footer/footer.component';

type LoginMode = 'web' | 'centre';

@Component({
  selector: 'app-connexion',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, FooterComponent],
  template: `
    <a class="skip-link" href="#main-content">Aller au contenu principal</a>

    <div class="login-page">
      <div class="sm-signature-bar" aria-hidden="true"></div>

      <main id="main-content" tabindex="-1" class="lg-wrap">
        <section class="lg-card" aria-labelledby="login-title">
          <div class="lg-logo">
            <a routerLink="/" aria-label="Retour à l'accueil SafeMama.AI">
              <img
                src="assets/logo/logo_safemama_vert.png"
                alt="Logo SafeMama.AI"
                width="78"
                height="78"
              />
            </a>
          </div>

          <h1 id="login-title">{{ heading() }}</h1>
          <p class="lg-lead">{{ subtitle() }}</p>

          @if (apiError(); as errorText) {
            <div class="sm-alert sm-alert-danger lg-error" role="alert">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <div>
                <strong>Connexion impossible</strong>
                <span>{{ errorText }}</span>
              </div>
            </div>
          }

          <form [formGroup]="form" (ngSubmit)="onSubmit()" novalidate>
            <div class="sm-field">
              <label class="sm-label" for="identifiant">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" />
                </svg>
                <span>Numéro de téléphone ou e-mail</span>
              </label>

              <p id="identifiant-hint" class="sm-hint">
                Format accepté : +226 70 12 34 56, 70123456 ou votre adresse e-mail.
              </p>

              <input
                id="identifiant"
                name="username"
                type="text"
                formControlName="identifiant"
                class="sm-input"
                [class.is-invalid]="isFieldInvalid('identifiant')"
                autocomplete="username"
                spellcheck="false"
                autocapitalize="off"
                enterkeyhint="next"
                required
                placeholder="+226 70 12 34 56"
                [attr.aria-invalid]="isFieldInvalid('identifiant')"
                [attr.aria-describedby]="isFieldInvalid('identifiant') ? 'identifiant-hint identifiant-error' : 'identifiant-hint'"
              />

              @if (isFieldInvalid('identifiant')) {
                <p id="identifiant-error" class="sm-field-error">
                  Veuillez saisir votre numéro de téléphone ou votre adresse e-mail.
                </p>
              }
            </div>

            <div class="sm-field">
              <label class="sm-label" for="motDePasse">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <rect x="3" y="11" width="18" height="11" rx="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                <span>Mot de passe</span>
              </label>

              <div class="pwd-wrap">
                <input
                  id="motDePasse"
                  name="password"
                  [type]="showPassword() ? 'text' : 'password'"
                  formControlName="motDePasse"
                  class="sm-input pwd-wrap__input"
                  [class.is-invalid]="isFieldInvalid('motDePasse')"
                  autocomplete="current-password"
                  enterkeyhint="done"
                  required
                  placeholder="Votre mot de passe"
                  [attr.aria-invalid]="isFieldInvalid('motDePasse')"
                  [attr.aria-describedby]="isFieldInvalid('motDePasse') ? 'motDePasse-error' : null"
                />

                <button
                  type="button"
                  class="pwd-wrap__toggle"
                  (click)="togglePassword()"
                  [attr.aria-pressed]="showPassword()"
                  [attr.aria-label]="showPassword() ? 'Masquer le mot de passe' : 'Afficher le mot de passe'"
                >
                  @if (showPassword()) {
                    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  } @else {
                    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  }
                </button>
              </div>

              @if (isFieldInvalid('motDePasse')) {
                <p id="motDePasse-error" class="sm-field-error">
                  Veuillez saisir votre mot de passe.
                </p>
              }
            </div>

            <div class="lg-options">
              <label class="lg-checkbox">
                <input type="checkbox" formControlName="rememberMe" />
                <span>Se souvenir de moi</span>
              </label>

              <span class="lg-forgot">Mot de passe oublié ? Contactez le CSPS</span>
            </div>

            <button
              type="submit"
              class="sm-btn sm-btn-primary sm-btn-block lg-submit"
              [disabled]="submitting()"
            >
              @if (submitting()) {
                <span class="sm-spinner" aria-hidden="true"></span>
                <span>Connexion en cours...</span>
              } @else {
                <span>Se connecter</span>
              }
            </button>
          </form>

          <div class="lg-links">
            @if (isCentreMode()) {
              <p>
                Vous êtes patiente ou ASC ?
                <a routerLink="/connexion">Connexion espace web</a>
              </p>
            } @else {
              <p>
                Vous êtes agent de santé ou administrateur ?
                <a routerLink="/connexion-centre">Connexion centre de santé</a>
              </p>
            }
            <p class="lg-back">
              <a routerLink="/">← Retour à l'accueil</a>
            </p>
          </div>
        </section>
      </main>

      <app-footer />
    </div>
  `,
  styles: `
    .login-page {
      min-height: 100dvh;
      display: flex;
      flex-direction: column;
      background: #F1F5F4;
    }

    .lg-wrap {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 40px 20px;

      &:focus {
        outline: none;
      }
    }

    .lg-card {
      width: 100%;
      max-width: 440px;
      background: #ffffff;
      border: 1px solid var(--sm-border);
      border-radius: var(--sm-radius-lg);
      padding: 36px 32px;
      box-shadow: 0 10px 28px rgba(15, 23, 42, 0.07);

      h1 {
        margin: 0;
        text-align: center;
        font-size: 24px;
        font-weight: 800;
        color: var(--sm-emerald-heading);
      }
    }

    .lg-logo {
      display: flex;
      justify-content: center;
      margin-bottom: 18px;

      a {
        display: inline-flex;
        border-radius: 14px;
      }

      img {
        height: 78px;
        width: auto;
        object-fit: contain;
      }
    }

    .lg-lead {
      margin: 6px 0 24px;
      text-align: center;
      color: var(--sm-muted);
      font-size: 14px;
    }

    .lg-error {
      margin-bottom: 18px;

      svg {
        flex-shrink: 0;
        margin-top: 2px;
      }
    }

    .pwd-wrap {
      position: relative;
      display: flex;
      align-items: center;
    }

    .pwd-wrap__input {
      padding-right: 52px;
    }

    .pwd-wrap__toggle {
      position: absolute;
      right: 4px;
      width: 44px;
      height: 44px;
      border: 0;
      border-radius: 10px;
      background: transparent;
      color: var(--sm-muted);
      display: grid;
      place-items: center;
      cursor: pointer;

      &:hover {
        background: #F1F5F9;
        color: var(--sm-ink);
      }
    }

    .lg-options {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      margin: 4px 0 22px;
      font-size: 13px;
    }

    .lg-checkbox {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-height: 44px;
      cursor: pointer;
      color: var(--sm-ink);
      font-weight: 500;

      input[type='checkbox'] {
        width: 18px;
        height: 18px;
        accent-color: var(--sm-green-text);
        cursor: pointer;
      }
    }

    .lg-forgot {
      color: var(--sm-muted);
      font-size: 12px;
    }

    .lg-submit {
      min-height: 52px;
      font-size: 16px;
    }

    .lg-links {
      margin-top: 22px;
      padding-top: 18px;
      border-top: 1px solid var(--sm-border);
      text-align: center;
      font-size: 14px;
      color: var(--sm-muted);

      p {
        margin: 0 0 10px;
      }

      a {
        color: var(--sm-teal-dark);
        font-weight: 700;
        text-decoration: none;

        &:hover {
          text-decoration: underline;
        }
      }
    }

    .lg-back {
      margin-bottom: 0 !important;
      font-size: 13px;
    }

    @media (max-width: 560px) {
      .lg-wrap {
        padding: 24px 16px;
      }

      .lg-card {
        padding: 28px 20px;
      }
    }
  `,
})
export class ConnexionComponent {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);

  private readonly mode: LoginMode =
    this.route.snapshot.data['mode'] === 'centre' ? 'centre' : 'web';

  protected readonly isCentreMode = computed(() => this.mode === 'centre');
  protected readonly heading = computed(() =>
    this.mode === 'centre' ? 'Connexion centre de santé' : 'Connexion'
  );
  protected readonly subtitle = computed(() =>
    this.mode === 'centre'
      ? 'Espace Agent de santé et Administrateur — votre profil est détecté automatiquement.'
      : 'Accédez à votre espace SafeMama — votre espace est déterminé par votre compte.'
  );

  protected readonly showPassword = signal(false);
  protected readonly submitting = signal(false);
  protected readonly submitted = signal(false);
  protected readonly apiError = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    identifiant: ['', [Validators.required]],
    motDePasse: ['', [Validators.required]],
    rememberMe: [true],
  });

  protected togglePassword(): void {
    this.showPassword.update((visible) => !visible);
  }

  protected isFieldInvalid(field: 'identifiant' | 'motDePasse'): boolean {
    const control = this.form.controls[field];
    return control.invalid && (control.touched || this.submitted());
  }

  protected onSubmit(): void {
    this.submitted.set(true);
    this.apiError.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { identifiant, motDePasse, rememberMe } = this.form.getRawValue();
    this.submitting.set(true);

    this.authService
      .login(
        {
          identifiant: identifiant.trim(),
          motDePasse,
        },
        rememberMe
      )
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: (response) => {
          const user = response.utilisateur;
          if (user.doitChangerMotDePasse) {
            this.toastService.info(
              'Pour votre sécurité, veuillez définir un nouveau mot de passe avant de continuer.',
              'Changement requis'
            );
            void this.router.navigateByUrl('/changer-mot-de-passe');
            return;
          }

          this.toastService.success(
            `Bienvenue, ${user.prenom} ${user.nom}.`,
            'Connexion réussie'
          );

          const targetUrl = this.resolvePostLoginRedirect(user.role);
          void this.router.navigateByUrl(targetUrl);
        },
        error: (err: unknown) => {
          const parsed = this.authService.parseError(err);
          this.apiError.set(parsed.message);
        },
      });
  }

  private resolvePostLoginRedirect(role: Role): string {
    const requested = this.route.snapshot.queryParams['redirect'];
    const defaultRoute = getDefaultRouteForRole(role);

    if (
      typeof requested === 'string' &&
      requested.startsWith(defaultRoute) &&
      !requested.startsWith('//')
    ) {
      return requested;
    }
    return defaultRoute;
  }
}
