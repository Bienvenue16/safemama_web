import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { ConseilsService } from '../services/conseils.service';
import { ConseilEducatif } from '../models/patiente.models';

/**
 * 03-01 — Accueil Patiente (maquette f-03-01).
 *
 * Contenu : rendez-vous prochain (non disponible — état honnête), CTA Chatbot,
 * alerte 112, derniers conseils publiés (3 premiers conseils réels).
 */
@Component({
  selector: 'app-accueil-patiente',
  standalone: true,
  imports: [RouterLink, StatusBadgeComponent],
  template: `
    <!-- Prochain rendez-vous : endpoint patientes/suivi non monté — état honnête -->
    <article class="sm-card ac-rdv ac-rdv--empty" aria-label="Prochain rendez-vous">
      <div class="ac-rdv__top">
        <h3>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
          Prochain rendez-vous
        </h3>
        <app-status-badge tone="teal">Aucune donnée</app-status-badge>
      </div>
      <p class="ac-rdv__empty">
        Aucun rendez-vous n'est affiché ici : le suivi patiente par endpoint de rendez-vous
        n'est pas encore monté côté backend. Vos rendez-vous seront listés dès qu'il sera disponible.
      </p>
    </article>

    <a
      routerLink="/patiente/chatbot"
      class="sm-btn sm-btn-teal ac-cta"
      aria-label="Poser une question au Chatbot"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12z"/></svg>
      Poser une question au Chatbot
    </a>

    <article class="sm-alert sm-alert-danger ac-urgence" aria-label="Alerte 112">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/></svg>
      <div>
        <strong>Urgence ? Appelez le 112</strong>
        <p>Saignements, douleurs fortes, bébé qui ne bouge plus…</p>
      </div>
      <a href="tel:112" class="ac-urgence__call" aria-label="Appeler le 112">112</a>
    </article>

    <h3 class="ac-section-title">Derniers conseils publiés</h3>

    @for (conseil of conseils(); track conseil.id) {
      <a
        class="sm-card ac-conseil"
        [routerLink]="['/patiente/conseils', conseil.id]"
        [attr.aria-label]="'Lire le conseil : ' + conseil.titre"
      >
        <div class="ac-conseil__body">
          <b>{{ conseil.titre }}</b>
          <div class="ac-conseil__meta">
            <app-status-badge tone="teal">{{ conseil.categorie }}</app-status-badge>
            <span>{{ conseil.source }} · {{ conseil.datePublication }}</span>
          </div>
        </div>
      </a>
    }

    <a class="ac-history" routerLink="/patiente/historique">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
      Vos conversations précédentes <span aria-hidden="true">→</span>
    </a>
  `,
  styles: `
    .ac-rdv {
      margin-top: 2px;
      border-left: 5px solid var(--sm-coral);
    }

    .ac-rdv__top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;

      h3 {
        margin: 0;
        font-size: 15px;
        font-weight: 700;
        color: var(--sm-ink);
        display: flex;
        align-items: center;
        gap: 8px;

        svg {
          color: var(--sm-coral);
        }
      }
    }

    .ac-rdv__empty {
      margin: 10px 0 0;
      font-size: 14px;
      line-height: 1.6;
      color: var(--sm-muted);
    }

    .ac-cta {
      display: flex;
      width: 100%;
      margin-top: 12px;
      font-size: 16px;
      min-height: 54px;
    }

    .ac-urgence {
      margin-top: 12px;
      align-items: center;
      justify-content: space-between;

      svg {
        flex-shrink: 0;
        color: var(--sm-red-text);
      }

      strong {
        color: var(--sm-red-text);
        font-size: 15px;
      }

      p {
        margin: 4px 0 0;
        font-size: 13px;
      }
    }

    .ac-urgence__call {
      flex-shrink: 0;
      min-width: 64px;
      min-height: 52px;
      border-radius: var(--sm-radius-md);
      background: var(--sm-red-text);
      color: #ffffff;
      display: grid;
      place-items: center;
      font-size: 22px;
      font-weight: 800;
      text-decoration: none;
    }

    .ac-section-title {
      margin: 20px 0 4px;
      font-size: 15px;
      font-weight: 800;
      color: var(--sm-ink);
    }

    .ac-conseil {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-top: 10px;
      padding: 10px 12px;
      text-decoration: none;
      color: inherit;
      transition: transform 0.15s ease, box-shadow 0.15s ease;

      &:hover {
        transform: translateY(-2px);
        box-shadow: var(--sm-shadow-elevated);
      }
    }

    .ac-conseil__thumb {
      width: 88px;
      height: 70px;
      border-radius: var(--sm-radius-sm);
      object-fit: cover;
      flex-shrink: 0;
    }

    .ac-conseil__body {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 8px;

      b {
        font-size: 15px;
        color: var(--sm-ink);
        line-height: 1.35;
      }
    }

    .ac-conseil__meta {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      font-size: 12px;
      color: var(--sm-muted);
    }

    .ac-history {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-top: 14px;
      padding: 12px 14px;
      border-radius: var(--sm-radius-md);
      border: 1px dashed var(--sm-border-strong);
      background: #FFFFFF;
      color: var(--sm-teal-dark);
      font-weight: 700;
      font-size: 14px;
      text-decoration: none;

      svg {
        color: var(--sm-teal-dark);
      }

      &:hover {
        border-color: var(--sm-teal-dark);
        background: var(--sm-teal-50);
      }
    }

    @media (max-width: 480px) {
      .ac-conseil__thumb {
        width: 70px;
        height: 60px;
      }
    }
  `,
})
export class AccueilPatienteComponent implements OnInit {
  private readonly conseilsService = inject(ConseilsService);

  protected readonly conseils = signal<ConseilEducatif[]>([]);

  ngOnInit(): void {
    this.conseilsService
      .list()
      .subscribe((list) => this.conseils.set(list.slice(0, 3)));
  }

}
