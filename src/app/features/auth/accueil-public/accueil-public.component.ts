import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FooterComponent } from '../../../shared/layout/footer/footer.component';

@Component({
  selector: 'app-accueil-public',
  standalone: true,
  imports: [RouterLink, FooterComponent],
  template: `
    <a class="skip-link" href="#main-content">Aller au contenu principal</a>

    <div class="public-page">
      <div class="sm-signature-bar" aria-hidden="true"></div>

      <main id="main-content" tabindex="-1" class="auth-shell">
        <section class="ah-hero" aria-labelledby="hero-title">
          <div class="ah-photo">
            <img
              src="assets/reference/accueil_photo_propre.jpg"
              alt="Femme enceinte souriante au Burkina Faso"
              fetchpriority="high"
            />
          </div>

          <div class="ah-copy">
            <div class="ah-brand">
              <img
                src="assets/logo/logo_safemama_vert.png"
                alt="Logo SafeMama.AI"
                width="74"
                height="74"
              />
              <div>
                <div class="ah-word">Safe<strong>Mama</strong></div>
                <p class="ah-tag">Santé maternelle et infantile, notre priorité</p>
              </div>
            </div>

            <div class="ah-line" aria-hidden="true"></div>

            <h1 id="hero-title">Ensemble pour une maternité en bonne santé</h1>
            <p class="ah-sub">
              Suivre, accompagner et protéger les femmes enceintes et leurs enfants au Burkina Faso.
            </p>

            <ul class="ah-feat">
              <li>
                <span class="ah-feat__icon" aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                </span>
                <span>Suivi prénatal et vaccinal sécurisé</span>
              </li>
              <li>
                <span class="ah-feat__icon" aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
                </span>
                <span>Rendez-vous et rappels SMS / vocaux</span>
              </li>
              <li>
                <span class="ah-feat__icon" aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                </span>
                <span>Conseils validés et orientation CSPS</span>
              </li>
            </ul>
          </div>

          <div class="ah-wave">
            <p>« Une mère en bonne santé, c'est un avenir meilleur pour l'enfant »</p>
          </div>
        </section>

        <section class="ah-form" aria-labelledby="welcome-title">
          <div class="ah-card">
            <h2 id="welcome-title">Bienvenue sur <span>SafeMama</span></h2>
            <p class="ah-lead">
              Accompagner chaque maman et chaque enfant avec des rappels adaptés,
              des conseils validés OMS/UNICEF et un lien direct avec les centres de santé (CSPS).
            </p>

            <a class="sm-btn sm-btn-primary sm-btn-block ah-cta" routerLink="/connexion">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                <polyline points="10 17 15 12 10 7" />
                <line x1="15" y1="12" x2="3" y2="12" />
              </svg>
              <span>Se connecter</span>
            </a>

            <div class="ah-or" aria-hidden="true">ou</div>

            <a class="sm-btn sm-btn-outline sm-btn-block ah-cta" routerLink="/connexion-centre">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v3M12 14v3M16 14v3" />
              </svg>
              <span>Connexion avec le centre de santé</span>
            </a>

            <p class="ah-note">
              Pas encore de compte ? Rapprochez-vous de votre CSPS ou de l'administrateur de la plateforme.
            </p>

            <p class="ah-hint">
              Urgence ? Appelez le <a href="tel:112"><strong>112</strong></a> · Assistance
              <a href="tel:+22662051006">+226 62 05 10 06</a>
            </p>
          </div>
        </section>
      </main>

      <app-footer />
    </div>
  `,
  styles: `
    .public-page {
      min-height: 100dvh;
      display: flex;
      flex-direction: column;
      background: #ffffff;
    }

    .auth-shell {
      flex: 1;
      display: grid;
      grid-template-columns: 1.08fr 1fr;
      min-height: 640px;

      &:focus {
        outline: none;
      }
    }

    .ah-hero {
      position: relative;
      overflow: hidden;
      background: linear-gradient(180deg, #F4FBF7 0%, #E9F7EF 100%);
      padding: 44px 52px 128px;
      display: flex;
      flex-direction: column;
    }

    .ah-photo {
      position: absolute;
      top: 0;
      right: 0;
      width: 42%;
      height: 78%;
      overflow: hidden;
      border-bottom-left-radius: 140px;

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: center 25%;
      }
    }

    .ah-copy {
      position: relative;
      z-index: 2;
      max-width: 56%;
    }

    .ah-brand {
      display: flex;
      align-items: center;
      gap: 14px;

      img {
        width: 74px;
        height: 74px;
        object-fit: contain;
        flex-shrink: 0;
      }
    }

    .ah-word {
      font-family: var(--sm-font-display);
      font-size: clamp(32px, 3vw, 44px);
      font-weight: 800;
      letter-spacing: -0.02em;
      color: var(--sm-emerald-heading);
      line-height: 1;

      strong {
        color: var(--sm-green-text);
        font-weight: 800;
      }
    }

    .ah-tag {
      font-style: italic;
      color: var(--sm-ink-soft);
      font-size: 14px;
      margin: 6px 0 0;
    }

    .ah-line {
      width: 190px;
      height: 3px;
      border-radius: 3px;
      background: linear-gradient(90deg, var(--sm-green), transparent);
      margin: 20px 0 22px;
    }

    .ah-copy h1 {
      font-size: clamp(28px, 2.8vw, 38px);
      line-height: 1.15;
      color: var(--sm-emerald-heading);
      margin: 0;
      font-weight: 800;
    }

    .ah-sub {
      color: var(--sm-ink-soft);
      font-size: 16px;
      line-height: 1.5;
      margin: 14px 0 0;
    }

    .ah-feat {
      list-style: none;
      padding: 0;
      margin: 26px 0 0;
      display: flex;
      flex-direction: column;
      gap: 12px;

      li {
        display: flex;
        gap: 14px;
        align-items: center;
        font-size: 15px;
        color: var(--sm-ink);
        font-weight: 600;
      }
    }

    .ah-feat__icon {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: #DFF5EA;
      display: grid;
      place-items: center;
      color: var(--sm-green-text);
      flex-shrink: 0;
    }

    .ah-wave {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 32%;
      background: linear-gradient(180deg, #16A34A 0%, var(--sm-emerald) 60%);
      clip-path: ellipse(88% 100% at 54% 100%);
      z-index: 1;
      display: flex;
      align-items: flex-end;
      padding: 0 52px 28px;

      p {
        margin: 0;
        color: #ffffff;
        font-style: italic;
        font-size: 17px;
        line-height: 1.4;
        max-width: 440px;
      }
    }

    .ah-form {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 40px 48px;
      background: #ffffff;
    }

    .ah-card {
      width: 100%;
      max-width: 480px;

      h2 {
        font-size: clamp(26px, 2.5vw, 34px);
        color: var(--sm-emerald-heading);
        margin: 0;
        text-align: center;
        font-weight: 800;

        span {
          color: var(--sm-green-text);
        }
      }
    }

    .ah-lead {
      text-align: center;
      color: var(--sm-ink-soft);
      margin: 10px 0 28px;
      font-size: 15px;
      line-height: 1.55;
    }

    .ah-cta {
      min-height: 54px;
      font-size: 16px;
    }

    .ah-or {
      display: flex;
      align-items: center;
      gap: 14px;
      color: var(--sm-muted);
      margin: 18px 0;
      font-size: 14px;

      &::before,
      &::after {
        content: '';
        flex: 1;
        height: 1px;
        background: var(--sm-border);
      }
    }

    .ah-note {
      text-align: center;
      margin: 24px 0 0;
      font-size: 14px;
      color: var(--sm-ink-soft);
    }

    .ah-hint {
      margin: 14px 0 0;
      font-size: 13px;
      color: var(--sm-muted);
      text-align: center;

      a {
        color: var(--sm-emerald);
        font-weight: 700;
        text-decoration: none;

        &:hover {
          text-decoration: underline;
        }
      }
    }

    @media (max-width: 960px) {
      .auth-shell {
        grid-template-columns: 1fr;
        min-height: auto;
      }

      .ah-hero {
        padding: 0 0 24px;
      }

      .ah-photo {
        position: relative;
        top: auto;
        right: auto;
        width: 100%;
        height: 240px;
        border-radius: 0 0 40px 40px;
      }

      .ah-copy {
        max-width: none;
        padding: 22px 22px 0;
      }

      .ah-wave {
        position: relative;
        height: auto;
        clip-path: none;
        background: transparent;
        padding: 18px 22px 0;

        p {
          color: var(--sm-emerald);
          font-size: 15px;
          max-width: none;
        }
      }

      .ah-form {
        padding: 28px 20px 36px;
      }
    }
  `,
})
export class AccueilPublicComponent {}
