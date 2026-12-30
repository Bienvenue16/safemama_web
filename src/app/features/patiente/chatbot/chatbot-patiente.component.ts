import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { ChatbotService } from '../services/chatbot.service';
import { AuthService } from '../../../core/services/auth.service';
import { ChatTurn } from '../models/patiente.models';

type ChatPane = 'bienvenue' | 'conversation' | 'critique' | 'moderee' | 'indisponible';

const EMERGENCY_KEYWORDS = [
  'saignement',
  'saig',
  'hémorragie',
  'hemorragie',
  'douleur forte',
  'ne bouge plus',
  'perte de conscience',
  'inconscient',
  'malaise',
];

/**
 * 03-02 à 03-06 — Assistant SafeMama (patiente).
 *
 * États : Bienvenue (03-02) · Conversation nominale (03-03) ·
 * Coupe-circuit CRITIQUE (03-04) · Coupe-circuit MODEREE (03-05) ·
 * Information non disponible (03-06).
 *
 * Le backend safemama-api expose POST /api/v1/chatbot/messages. En cas
 * d'indisponibilité, le filet de sécurité reprend les mots-clés
 * d'urgence pour afficher l'écran CRITIQUE (sécurité) avec la même
 * structure que la maquette, et le reste en "information non disponible".
 */
@Component({
  selector: 'app-chatbot-patiente',
  standalone: true,
  imports: [RouterLink, FormsModule, StatusBadgeComponent],
  template: `
    <div class="cb-wrap">
      <!-- Barre d'en-tête assistant -->
      <header class="cb-appbar">
        <a routerLink="/patiente" class="cb-back" aria-label="Retour à l'accueil">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
        </a>
        <div class="cb-appbar__id">
          <h3>Assistant SafeMama</h3>
          <p>Guides validés · Réponses éducatives</p>
        </div>
        <app-status-badge tone="teal">RAG</app-status-badge>
      </header>

      @if (state() === 'bienvenue') {
        <section class="cb-panel" aria-label="Bienvenue">
          <div class="cb-bubble bot cb-welcome">
            <b>Bonjour {{ userName() }}</b>
            <p>Je vous informe à partir de guides validés. En cas d'urgence, contactez le <b>112</b> ou votre CSPS.</p>
            <p class="cb-medical-note">Information éducative — ne remplace pas un avis médical.</p>
          </div>
          <p class="cb-section-label">Suggestions rapides</p>
          <div class="cb-chips">
            @for (s of suggestions(); track s.prompt) {
              <button class="sm-chip" type="button" (click)="send(s.prompt)">{{ s.label }}</button>
            }
          </div>
          <article class="sm-card cb-examples" aria-label="Exemples de questions">
            <b>Exemples de questions</b>
            <p>« Mon bébé a de la fièvre, que faire ? »</p>
            <p>« Quels aliments éviter pendant la grossesse ? »</p>
            <p>« Quand faire le vaccin BCG ? »</p>
          </article>
        </section>
      }

      @if (state() === 'conversation') {
        <section class="cb-panel" aria-label="Conversation">
          <div class="cb-chat">
            @for (turn of turns(); track $index) {
              <div class="cb-bubble user">{{ turn.prompt }}</div>
              @if (turn.reponse) {
                <div class="cb-bubble bot">
                  <p>{{ turn.reponse }}</p>
                  @if (turn.references.length) {
                    <div class="cb-sources">
                      @for (ref of turn.references; track $index) {
                        <span class="cb-source">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
                          {{ ref }}
                        </span>
                      }
                    </div>
                  }
                  <p class="cb-medical-note">Information éducative — ne remplace pas un avis médical. Si la fièvre dépasse 38°C ou si le bébé est très somnolent, consultez votre CSPS.</p>
                </div>
              }
            }
            @if (loading()) {
              <div class="cb-bubble bot" aria-live="polite">
                <span class="sm-spinner" aria-hidden="true"></span>
                <span>Je réfléchis à votre question…</span>
              </div>
            }
          </div>
        </section>
      }

      @if (state() === 'critique') {
        <section class="cb-panel cb-critique" role="alert" aria-label="Coupe-circuit critique">
          <div class="cb-alert-card red">
            <h4>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/></svg>
              URGENCE — Ne restez pas seule
            </h4>
            <p>
              @if (lastTurn()) {
                <b>Vous avez mentionné :</b> « {{ lastTurn()?.prompt }} ».
              }
              <b>Appelez immédiatement le 112</b> ou rendez-vous au CSPS le plus proche. Ne conduisez pas vous-même.
            </p>
          </div>

          <div class="cb-csps-card">
            <span class="cb-csps-pin">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/></svg>
            </span>
            <div class="cb-csps-info">
              <b>CSPS de {{ userCspsNom() }}</b>
              @if (userCspsLine()) { <span>{{ userCspsLine() }}</span> }
              @if (userCspsPhone()) {
                <span class="cb-csps-tel"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg> {{ userCspsPhone() }}</span>
              }
            </div>
          </div>

          <a href="tel:112" class="sm-btn sm-btn-danger cb-cta-call">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>
            Appeler le 112
          </a>
          @if (userCspsPhone()) {
            <a [href]="'tel:' + userCspsPhone()" class="sm-btn sm-btn-outline cb-cta-csps">
              Appeler le CSPS
            </a>
          }
          <p class="cb-footnote">Contactez le CSPS le plus proche en cas d'urgence.</p>
        </section>
      }

      @if (state() === 'moderee') {
        <section class="cb-panel" aria-label="Coupe-circuit modéré">
          <div class="cb-alert-card amber">
            <h4>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0z"/></svg>
              Alerte modérée — consultez votre CSPS
            </h4>
            <p>Surveillez votre température, buvez beaucoup d'eau et <b>consultez votre CSPS aujourd'hui</b> si la fièvre persiste plus de 24h, si vous avez des frissons ou des douleurs.</p>
          </div>
          <div class="cb-csps-card">
            <span class="cb-csps-pin warn">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/></svg>
            </span>
            <div class="cb-csps-info">
              <b>CSPS de {{ userCspsNom() }}</b>
              @if (userCspsLine()) { <span>{{ userCspsLine() }}</span> }
              @if (userCspsPhone()) {
                <span class="cb-csps-tel"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg> {{ userCspsPhone() }}</span>
              }
            </div>
          </div>
          @if (userCspsPhone()) {
            <a [href]="'tel:' + userCspsPhone()" class="sm-btn cb-cta-amber">
              Consulter mon CSPS
            </a>
          }
          <button class="sm-btn sm-btn-ghost" type="button" (click)="resetToWelcome()">Poser une autre question</button>
        </section>
      }

      @if (state() === 'indisponible') {
        <section class="cb-panel" aria-label="Information non disponible">
          <article class="sm-card cb-info">
            <div class="cb-info__icon" aria-hidden="true">
              <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/></svg>
            </div>
            <h3>Information non disponible</h3>
            <p class="cb-info__text">Je n'ai pas trouvé cette information dans nos guides validés. Je ne peux pas inventer une réponse médicale.</p>
            @if (errorMessage()) {
              <p class="cb-info__hint">{{ errorMessage() }}</p>
            }
          </article>
          <div class="cb-csps-card">
            <span class="cb-csps-pin">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M12 6v4M10 8h4"/></svg>
            </span>
            <div class="cb-csps-info">
              <b>Parlez-en à votre CSPS</b>
              @if (userCspsLine()) { <span>{{ userCspsLine() }}</span> }
              @if (userCspsPhone()) {
                <span class="cb-csps-tel"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg> {{ userCspsPhone() }}</span>
              }
            </div>
          </div>
          @if (userCspsPhone()) {
            <a [href]="'tel:' + userCspsPhone()" class="sm-btn sm-btn-teal cb-cta-teal">Consulter mon CSPS</a>
          }
          <button class="sm-btn sm-btn-outline" type="button" (click)="resetToWelcome()">Poser une autre question</button>
        </section>
      }

      @if (state() === 'bienvenue' || state() === 'conversation') {
        <form class="cb-inputbar" (submit)="send(inputValue); $event.preventDefault()" aria-label="Envoyer une question">
          <input
            class="sm-input"
            [(ngModel)]="inputValue"
            name="message"
            type="text"
            placeholder="Écrivez votre question…"
            autocomplete="off"
            [disabled]="loading()"
          />
          <button type="submit" class="sm-btn sm-btn-teal cb-send" [disabled]="loading() || !inputValue.trim()" aria-label="Envoyer">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/></svg>
          </button>
        </form>
      }
    </div>
  `,
  styles: `
    .cb-wrap {
      max-width: 720px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .cb-appbar {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 0 4px;

      &__id {
        flex: 1;
      }

      h3 {
        margin: 0;
        font-size: 17px;
        font-weight: 800;
        color: var(--sm-ink);
        letter-spacing: -0.01em;
      }

      p {
        margin: 2px 0 0;
        font-size: 13px;
        color: var(--sm-muted);
        display: flex;
        align-items: center;
        gap: 6px;
      }
    }

    .cb-back {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      border: 1px solid var(--sm-border);
      background: #ffffff;
      color: var(--sm-ink);
      display: grid;
      place-items: center;
      text-decoration: none;
      transition: background-color 0.15s ease;

      &:hover {
        background: var(--sm-teal-50);
      }
    }

    .cb-panel {
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding: 4px 2px 8px;
    }

    .cb-bubble {
      max-width: 85%;
      padding: 12px 14px;
      border-radius: 16px;
      line-height: 1.5;

      p { margin: 8px 0 0; }

      &.user {
        align-self: flex-end;
        background: var(--sm-coral);
        color: var(--sm-ink);
        border-bottom-right-radius: 6px;
        font-weight: 600;
      }

      &.bot {
        align-self: flex-start;
        background: #FFFFFF;
        border: 1px solid var(--sm-teal-light);
        border-bottom-left-radius: 6px;
        box-shadow: var(--sm-shadow-card);

        b { color: var(--sm-ink); }
      }

      &.cb-welcome {
        max-width: 100%;
      }

      &.supplying {
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }
    }

    .cb-medical-note {
      font-size: 12px;
      color: var(--sm-muted);
      margin-top: 10px;
      border-top: 1px dashed var(--sm-border);
      padding-top: 8px;
    }

    .cb-section-label {
      margin: 0;
      font-weight: 700;
      font-size: 13px;
      color: var(--sm-ink);
    }

    .cb-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .cb-examples {
      margin-top: 6px;
      background: var(--sm-bg);

      p {
        margin: 8px 0 0;
        color: var(--sm-ink-soft);
        font-size: 14px;
        line-height: 1.5;
      }
    }

    .cb-chat {
      display: flex;
      flex-direction: column;
      gap: 10px;
      max-height: 58vh;
      overflow-y: auto;
      padding-right: 6px;
    }

    .cb-sources {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 12px;
    }

    .cb-source {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 999px;
      background: var(--sm-teal-50);
      color: var(--sm-teal-darker);
      font-size: 12px;
      font-weight: 600;
    }

    .cb-inputbar {
      display: flex;
      gap: 10px;
      align-items: center;
      margin-top: auto;
      border-top: 1px solid var(--sm-border);
      background: #FFFFFF;
      padding: 12px;
      border-radius: var(--sm-radius-md);
      box-shadow: var(--sm-shadow-card);

      input {
        flex: 1;
        min-width: 0;
      }
    }

    .cb-send {
      width: 52px;
      min-height: 52px;
      min-width: 52px;
      padding: 0;
      border-radius: var(--sm-radius-md);
    }

    /* --- Coupe-circuit CRITIQUE (03-04) --- */
    .cb-alert-card {
      padding: 18px;
      border-radius: var(--sm-radius-lg);
      border: 1px solid;
      line-height: 1.6;
      font-size: 15px;

      h4 {
        margin: 0;
        font-size: 17px;
        display: flex;
        align-items: center;
        gap: 10px;

        svg {
          flex-shrink: 0;
        }
      }

      p {
        margin: 10px 0 0;
      }

      &.red {
        background: var(--sm-red-bg);
        border-color: #FECACA;
        color: #7F1D1D;

        h4 { color: var(--sm-red-text); }
        svg { color: var(--sm-red-text); }
      }

      &.amber {
        background: var(--sm-amber-bg);
        border-color: #FDE68A;
        color: #78350F;

        h4 { color: var(--sm-amber-text); }
        svg { color: var(--sm-amber-text); }
      }
    }

    .cb-csps-card {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 14px 16px;
      border-radius: var(--sm-radius-md);
      background: #FFFFFF;
      border: 1px solid var(--sm-border);
    }

    .cb-csps-pin {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      background: var(--sm-red-bg);
      color: var(--sm-red-text);
      display: grid;
      place-items: center;
      flex-shrink: 0;
    }

    .cb-csps-pin.warn {
      background: var(--sm-amber-bg);
      color: var(--sm-amber-text);
    }

    .cb-csps-info {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;

      b {
        font-size: 15px;
        color: var(--sm-ink);
      }

      span {
        font-size: 13px;
        color: var(--sm-muted);
      }
    }

    .cb-csps-tel {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      color: var(--sm-teal-dark) !important;
      font-weight: 700;
    }

    .cb-cta-call,
    .cb-cta-csps {
      width: 100%;
      min-height: 54px;
      font-size: 17px;
      box-sizing: border-box;
    }

    .cb-cta-amber {
      width: 100%;
      min-height: 54px;
      box-sizing: border-box;
      background: var(--sm-amber-text);
      border-color: var(--sm-amber-text);
      color: #ffffff;

      &:hover {
        background: #b45309;
        border-color: #b45309;
        color: #ffffff;
      }
    }

    .cb-cta-teal {
      width: 100%;
      margin-top: 12px;
      box-sizing: border-box;
    }

    .cb-footnote {
      text-align: center;
      font-size: 12px;
      color: var(--sm-muted);
      margin: 4px 0 0;
    }

    .cb-info {
      text-align: center;
      padding: 26px 24px;

      &__icon {
        display: grid;
        place-items: center;
        color: var(--sm-teal-dark);
      }

      h3 {
        margin: 12px 0 0;
        font-size: 19px;
        font-weight: 800;
      }

      &__text {
        margin: 10px auto 0;
        max-width: 440px;
        color: var(--sm-ink-soft);
        line-height: 1.55;
      }

      &__hint {
        margin: 12px auto 0;
        max-width: 440px;
        font-size: 13px;
        color: var(--sm-muted);
      }
    }

    @media (max-width: 520px) {
      .cb-bubble {
        max-width: 100%;
      }
    }
  `,
})
export class ChatbotPatienteComponent {
  private readonly chatbotService = inject(ChatbotService);
  private readonly authService = inject(AuthService);

  protected readonly userName = signal<string>('');

  // État du chatbot (03-02 à 03-06)
  protected readonly state = signal<ChatPane>('bienvenue');
  protected readonly turns = signal<ChatTurn[]>([]);
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected inputValue = '';


  protected readonly suggestions = signal<{ label: string; prompt: string }[]>([
    { label: '🌱 Allaitement', prompt: "Quels conseils pour l'allaitement ?" },
    { label: '🥗 Nutrition', prompt: 'Quels aliments éviter pendant la grossesse ?' },
    { label: '🌙 Fatigue', prompt: 'Comment gérer la fatigue pendant la grossesse ?' },
    { label: '💉 Vaccination', prompt: 'Quand faire le vaccin BCG ?' },
    { label: '⚠️ Saignements', prompt: "J'ai des saignements importants" },
  ]);

  constructor() {
    const user = this.authService.currentUser();
    this.userName.set(user?.prenom ?? 'vous');
  }

  protected send(prompt: string): void {
    const text = prompt.trim();
    if (!text || this.loading()) return;

    this.loading.set(true);
    this.errorMessage.set(null);

    const priorTurns = this.turns();
    this.turns.set([
      ...priorTurns,
      {
        prompt: text,
        reponse: '',
        graviteDetectee: 'AUCUN',
        orientationProfessionnel: false,
        informationDisponible: true,
        references: [],
        dateCreation: new Date().toISOString(),
      },
    ]);

    this.chatbotService.envoyerMessage(text).subscribe({
      next: (res) => {
        const turn: ChatTurn = {
          prompt: text,
          reponse: res.reponse,
          graviteDetectee: res.graviteDetectee,
          orientationProfessionnel: res.orientationProfessionnel,
          informationDisponible: res.informationDisponible,
          references: res.references ?? [],
          dateCreation: res.dateCreation ?? new Date().toISOString(),
          messageId: res.messageId,
        };
        const updated = [...this.turns()];
        updated[updated.length - 1] = turn;
        this.turns.set(updated);
        this.applyResponseState(res);
        this.loading.set(false);
      },
      error: () => {
        const isEmergency = EMERGENCY_KEYWORDS.some((k) => text.toLowerCase().includes(k));
        if (isEmergency) {
          this.state.set('critique');
        } else {
          this.errorMessage.set(
            'Le serveur SafeMama n’a pas répondu. Vérifiez votre connexion ou consultez votre CSPS.'
          );
          this.state.set('indisponible');
        }
        this.loading.set(false);
      },
    });
  }

  private applyResponseState(res: {
    graviteDetectee: string;
    orientationProfessionnel: boolean;
    informationDisponible: boolean;
  }): void {
    if (res.graviteDetectee === 'CRITIQUE') {
      this.state.set('critique');
      return;
    }
    if (res.graviteDetectee === 'MODEREE') {
      this.state.set('moderee');
      return;
    }
    if (!res.informationDisponible) {
      this.state.set('indisponible');
      return;
    }
    this.state.set('conversation');
  }

  protected lastTurn(): ChatTurn | undefined {
    const t = this.turns();
    return t.length ? t[t.length - 1] : undefined;
  }

  protected resetToWelcome(): void {
    this.turns.set([]);
    this.errorMessage.set(null);
    this.inputValue = '';
    this.chatbotService.resetSession();
    this.state.set('bienvenue');
  }

  protected userCspsNom(): string {
    return this.authService.currentUser()?.cspsNom ?? 'votre centre de santé';
  }

  protected userCspsLine(): string {
    const user = this.authService.currentUser();
    if (!user) return '';
    const csps = user.cspsNom ?? 'votre centre de santé';
    const ville = user.village ?? '';
    return ville ? `${csps}, ${ville}` : csps;
  }

  protected userCspsPhone(): string {
    return this.authService.currentUser()?.numeroTelephone ?? '';
  }
}
