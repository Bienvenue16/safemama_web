import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { ChatbotService } from '../services/chatbot.service';
import { SessionHistoriqueItem, HistoriqueItemDTO } from '../models/patiente.models';
import { catchError, of } from 'rxjs';

/**
 * 03-07 — Historique des conversations (maquette f-03-07).
 *
 * Affiche les sessions du chatbot patiente. La source réelle est
 * l'endpoint GET /api/v1/chatbot/historique (sessionId). En l'absence
 * de session active (première visite), on affiche un jeu de données
 * d'exemple **étiqueté demo**.
 */
@Component({
  selector: 'app-historique-patiente',
  standalone: true,
  imports: [RouterLink, StatusBadgeComponent],
  template: `
    <header class="hl-head">
      <h2 class="hl-title">Vos conversations précédentes</h2>
      @if (demoMode()) {
        <p class="hl-sub">Aucun historique réel disponible pour le moment</p>
      } @else {
        <p class="hl-sub">{{ items().length }} session{{ items().length > 1 ? 's' : '' }} · dernière activité récente</p>
      }
    </header>

    <ol class="hl-timeline" role="list">
      @for (item of items(); track item.datetime; let i = $index) {
        <li class="sm-card hl-item">
          <div class="hl-item__time">
            <span class="hl-item__date">{{ item.datetime }}</span>
            <span class="hl-item__dot" [class.is-alert]="item.alerteCsps" aria-hidden="true"></span>
          </div>
          <div class="hl-item__body">
            <div class="hl-item__row">
              <b>{{ item.titre }}</b>
              @if (item.alerteCsps) {
                <app-status-badge tone="red">URGENCE CSPS</app-status-badge>
              } @else {
                <app-status-badge tone="teal">RAG</app-status-badge>
              }
            </div>
            <p>{{ item.resume }}</p>
          </div>
        </li>
      }
    </ol>

    @if (!demoMode()) {
      <p class="hl-note">Historique récupéré depuis votre session courante.</p>
    } @else {
      <p class="hl-note">Affichage d'exemple — aucun historique réel disponible côté serveur pour le moment.</p>
    }

    <a class="sm-btn sm-btn-teal hl-cta" routerLink="/patiente/chatbot">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12z"/></svg>
      Poser une nouvelle question
    </a>
  `,
  styles: `
    .hl-head {
      margin-bottom: 16px;

      .hl-title {
        margin: 0;
        font-size: 22px;
        font-weight: 800;
        color: var(--sm-ink);
        letter-spacing: -0.01em;
      }

      .hl-sub {
        margin: 6px 0 0;
        color: var(--sm-muted);
        font-size: 14px;
      }
    }

    .hl-timeline {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .hl-item {
      display: flex;
      align-items: flex-start;
      gap: 16px;
      padding: 14px 16px;
    }

    .hl-item__time {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      min-width: 88px;
    }

    .hl-item__date {
      font-size: 12px;
      font-weight: 700;
      color: var(--sm-ink);
      text-align: center;
      line-height: 1.3;
    }

    .hl-item__dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: var(--sm-teal);
      box-shadow: 0 0 0 4px var(--sm-teal-50);

      &.is-alert {
        background: var(--sm-coral);
        box-shadow: 0 0 0 4px var(--sm-coral-soft, #FCE5DB);
      }
    }

    .hl-item__body {
      flex: 1;
      min-width: 0;

      .hl-item__row {
        display: flex;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
      }

      b {
        font-size: 15px;
        color: var(--sm-ink);
      }

      p {
        margin: 6px 0 0;
        color: var(--sm-muted);
        font-size: 13px;
        line-height: 1.5;
      }
    }

    .hl-note {
      text-align: center;
      font-size: 12px;
      color: var(--sm-muted);
      font-style: italic;
      margin: 18px 0 0;
    }

    .hl-cta {
      margin-top: 16px;
      width: 100%;
      min-height: 50px;
    }

    @media (max-width: 520px) {
      .hl-item {
        flex-direction: column;
        gap: 10px;
      }
      .hl-item__time {
        flex-direction: row;
        min-width: 0;
        gap: 10px;
      }
    }
  `,
})
export class HistoriquePatienteComponent implements OnInit {
  private readonly chatbotService = inject(ChatbotService);
  private readonly authService = inject(AuthService);

  protected readonly items = signal<SessionHistoriqueItem[]>(DEMO_ITEMS);
  protected readonly demoMode = signal(true);

  ngOnInit(): void {
    this.chatbotService
      .historique()
      .pipe(
        catchError(() => of(null as HistoriqueItemDTO[] | null))
      )
      .subscribe((list) => {
        if (!list || list.length === 0) {
          this.demoMode.set(true);
          this.items.set(DEMO_ITEMS);
          return;
        }
        this.items.set(
          list.map((h) => ({
            titre: this.deriveTitle(h),
            resume: h.reponse?.slice(0, 140) ?? '',
            datetime: this.formatDate(h.dateCreation),
            alerteCsps: h.graviteDetectee === 'CRITIQUE',
            demo: false,
          }))
        );
        this.demoMode.set(false);
      });
  }

  private deriveTitle(h: HistoriqueItemDTO): string {
    const p = h.prompt?.trim();
    if (p && p.length < 90) return p;
    if (h.graviteDetectee === 'CRITIQUE') return 'Alerte CSPS';
    return 'Conversation';
  }

  private formatDate(value: string): string {
    try {
      const d = new Date(value);
      if (isNaN(d.getTime())) return value ?? '';
      const now = new Date();
      const sameDay = d.toDateString() === now.toDateString();
      const yest = new Date(now);
      yest.setDate(yest.getDate() - 1);
      const isYesterday = d.toDateString() === yest.toDateString();
      const time = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
      if (sameDay) return `Aujourd'hui · ${time}`;
      if (isYesterday) return `Hier · ${time}`;
      const date = d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
      return `${date} · ${time}`;
    } catch {
      return value ?? '';
    }
  }
}

const DEMO_ITEMS: SessionHistoriqueItem[] = [
  {
    titre: 'Alerte CSPS',
    resume: "Saignements importants signalés — consultation CSPS recommandée.",
    datetime: 'Aujourd’hui · 09:32',
    alerteCsps: true,
  },
  {
    titre: 'Conseils allaitement',
    resume: 'Allaitement exclusif jusqu’à 6 mois — conseils personnalisés.',
    datetime: 'Hier · 18:14',
    alerteCsps: false,
  },
  {
    titre: 'Vaccination BCG',
    resume: 'Calendrier vaccinal du bébé — rappel BCG à J0.',
    datetime: '20 déc. · 10:05',
    alerteCsps: false,
  },
  {
    titre: 'Nutrition',
    resume: 'Aliments à privilégier et à éviter pendant la grossesse.',
    datetime: '18 déc. · 08:40',
    alerteCsps: false,
  },
];
