import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { ConseilsService } from '../services/conseils.service';
import { ConseilEducatif } from '../models/patiente.models';

/**
 * 03-09 — Détail du conseil éducatif (maquette f-03-09).
 *
 * Hero photo + titre + badges + paragraphes + source officielle
 * + CTA chatbot.
 */
@Component({
  selector: 'app-conseil-detail',
  standalone: true,
  imports: [RouterLink, StatusBadgeComponent],
  template: `
    @if (conseil(); as c) {
      <article class="cd-hero">
        <div class="cd-hero__overlay">
          <app-status-badge tone="teal">{{ c.categorie }}</app-status-badge>
          <h2 class="cd-title">{{ c.titre }}</h2>
          <p class="cd-meta">{{ c.source }} · publié le {{ c.datePublication }}</p>
        </div>
      </article>

      <section class="cd-body" aria-label="Contenu du conseil">
        @for (para of c.contenu; track $index) {
          <p class="cd-paragraph">{{ para }}</p>
        }
      </section>

      <article class="sm-card cd-source" aria-label="Source officielle">
        <header class="cd-source__head">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>
          <b>Source officielle</b>
        </header>
        <p>{{ c.source }} — validé par <b>{{ c.validateur }}</b>, {{ c.validateurRole }}</p>
      </article>

      <a class="sm-btn sm-btn-teal cd-cta" routerLink="/patiente/chatbot">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12z"/></svg>
        Poser une question au chatbot
      </a>

      <a class="cd-back" routerLink="/patiente/conseils">← Retour à la bibliothèque</a>
    } @else {
      <div class="sm-card cd-loading">
        @if (loading()) {
          <span class="sm-spinner" aria-hidden="true"></span>
          <p>Chargement du conseil…</p>
        } @else if (loadError()) {
          <p>{{ loadError() }}</p>
        } @else {
          <p>Conseil introuvable.</p>
        }
      </div>
    }
  `,
  styles: `
    .cd-hero {
      position: relative;
      border-radius: var(--sm-radius-lg);
      overflow: hidden;
      background: linear-gradient(160deg, var(--sm-teal-dark) 0%, var(--sm-teal-light) 100%);
      box-shadow: var(--sm-shadow-card);

      &__img {
        width: 100%;
        height: 220px;
        object-fit: cover;
        opacity: 0.55;
        display: block;
      }

      &__overlay {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        padding: 18px 20px 22px;
        background: linear-gradient(180deg, transparent 0%, rgba(0, 40, 30, 0.7) 35%, rgba(0, 40, 30, 0.92) 100%);
        color: #ffffff;
      }
    }

    .cd-title {
      margin: 12px 0 0;
      font-family: var(--sm-font-display);
      font-size: 24px;
      font-weight: 800;
      line-height: 1.2;
      letter-spacing: -0.01em;
      color: #ffffff;
    }

    .cd-meta {
      margin: 8px 0 0;
      font-size: 13px;
      color: #CCFBF1;
    }

    .cd-body {
      margin-top: 18px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .cd-paragraph {
      margin: 0;
      font-size: 16px;
      line-height: 1.65;
      color: var(--sm-ink-soft);
    }

    .cd-source {
      margin-top: 20px;
      background: var(--sm-teal-50);
      border-color: var(--sm-teal-light);

      &__head {
        display: flex;
        align-items: center;
        gap: 10px;
        color: var(--sm-teal-dark);

        svg {
          color: var(--sm-teal-dark);
        }

        b {
          font-size: 15px;
        }
      }

      p {
        margin: 10px 0 0;
        color: var(--sm-ink);
        line-height: 1.55;
        font-size: 14px;
      }

      &__demo {
        font-size: 12px !important;
        color: var(--sm-amber-text) !important;
        font-style: italic;
        margin-top: 8px !important;
      }
    }

    .cd-cta {
      width: 100%;
      margin-top: 18px;
      min-height: 52px;
    }

    .cd-back {
      display: block;
      text-align: center;
      margin: 14px auto 0;
      color: var(--sm-teal-dark);
      font-weight: 700;
      font-size: 14px;
      text-decoration: none;

      &:hover {
        text-decoration: underline;
      }
    }

    .cd-loading {
      text-align: center;
      padding: 40px 24px;

      p {
        color: var(--sm-muted);
      }
    }

    @media (max-width: 520px) {
      .cd-hero__img {
        height: 160px;
      }
      .cd-title {
        font-size: 20px;
      }
    }
  `,
})
export class ConseilDetailComponent implements OnInit {
  private readonly conseilsService = inject(ConseilsService);
  private readonly route = inject(ActivatedRoute);

  protected readonly conseil = signal<ConseilEducatif | null>(null);
  protected readonly loading = signal<boolean>(true);
  protected readonly loadError = signal<string | null>(null);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.loading.set(false);
      this.loadError.set('Aucun identifiant de conseil fourni.');
      return;
    }
    this.conseilsService.detail(id).subscribe((c) => {
      this.loading.set(false);
      if (c) {
        this.conseil.set(c);
        return;
      }
      this.loadError.set('Impossible de charger ce conseil — il est introuvable ou indisponible.');
    });
  }
}
