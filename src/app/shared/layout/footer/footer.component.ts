import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [RouterLink],
  template: `
    <footer class="sm-footer" role="contentinfo">
      <div class="sm-footer__inner">
        <div class="sm-col sm-brand">
          <div class="sm-brand-row">
            <img
              src="assets/logo/logo_safemama_blanc.png"
              alt="Logo SafeMama.AI"
              width="38"
              height="38"
            />
            <strong>SafeMama.ai</strong>
          </div>
          <p>
            Santé maternelle et infantile au Burkina Faso : suivi organisationnel,
            conseils validés et orientation rapide vers le CSPS.
            Information éducative ne remplaçant pas un avis médical.
          </p>
        </div>

        <div class="sm-col">
          <h2>Accès rapide</h2>
          <ul>
            <li><a routerLink="/">Accueil SafeMama</a></li>
            <li><a routerLink="/connexion">Espace Patiente &amp; ASC</a></li>
            <li><a routerLink="/connexion-centre">Espace Centre de santé</a></li>
          </ul>
        </div>

        <div class="sm-col">
          <h2>Cadre &amp; confiance</h2>
          <ul>
            <li><span>Sources OMS · UNICEF · PEV</span></li>
            <li><span>Confidentialité des données</span></li>
            <li><span>Aucun diagnostic médical</span></li>
          </ul>
        </div>

        <div class="sm-col sm-urg-box">
          <h2>Urgence médicale</h2>
          <a class="sm-urg-number" href="tel:112" aria-label="Appeler le 112 en cas d'urgence">
            112
          </a>
          <p>Saignements, douleurs fortes, fièvre élevée ou bébé qui ne bouge plus.</p>
        </div>

        <div class="sm-bottom">
          <span>© 2026 SafeMama.ai - Tous droits réservés</span>
          <span>Santé · Protection · Bien-être</span>
          <span>
            Assistance :
            <a href="tel:+22662051006">+226 62 05 10 06</a>
          </span>
        </div>
      </div>
    </footer>
  `,
  styles: `
    .sm-footer {
      flex: none;
      margin-top: auto;
      background: linear-gradient(180deg, var(--sm-emerald) 0%, var(--sm-emerald-dark) 100%);
      color: #CDEBDD;
      font-size: 13px;
      line-height: 1.5;
    }

    .sm-footer__inner {
      max-width: 1360px;
      margin: 0 auto;
      padding: 24px 32px 14px;
      display: grid;
      grid-template-columns: 1.6fr 1fr 1fr 1.2fr;
      gap: 20px 28px;
    }

    .sm-col h2 {
      margin: 0 0 10px;
      font-size: 12px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #ffffff;
      font-weight: 800;
    }

    .sm-col ul {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .sm-col a {
      color: #E6F4EE;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      min-height: 32px;

      &:hover {
        color: #ffffff;
        text-decoration: underline;
      }
    }

    .sm-col span {
      color: #CDEBDD;
    }

    .sm-brand-row {
      display: flex;
      align-items: center;
      gap: 10px;

      img {
        width: 38px;
        height: 38px;
        object-fit: contain;
      }

      strong {
        color: #ffffff;
        font-family: var(--sm-font-display);
        font-size: 18px;
        font-weight: 800;
      }
    }

    .sm-brand p {
      margin: 10px 0 0;
      color: #D5EDE3;
      max-width: 380px;
    }

    .sm-urg-box {
      background: rgba(255, 255, 255, 0.09);
      border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 14px;
      padding: 14px 16px;

      p {
        margin: 6px 0 0;
        color: #FEE2E2;
        font-size: 12px;
      }
    }

    .sm-urg-number {
      display: inline-block;
      font-family: var(--sm-font-display);
      font-size: 30px;
      font-weight: 800;
      color: #ffffff !important;
      line-height: 1.05;
      text-decoration: none;
    }

    .sm-bottom {
      grid-column: 1 / -1;
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px 16px;
      border-top: 1px solid rgba(255, 255, 255, 0.16);
      padding-top: 12px;
      font-size: 12px;
      color: #BFE3D3;

      a {
        color: #ffffff;
        font-weight: 600;
        text-decoration: none;

        &:hover {
          text-decoration: underline;
        }
      }
    }

    @media (max-width: 900px) {
      .sm-footer__inner {
        grid-template-columns: 1fr 1fr;
        padding: 20px 18px 14px;
        gap: 16px;
      }

      .sm-brand,
      .sm-bottom {
        grid-column: 1 / -1;
      }
    }

    @media (max-width: 560px) {
      .sm-footer__inner {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class FooterComponent {}
