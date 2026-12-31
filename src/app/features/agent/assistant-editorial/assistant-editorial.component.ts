import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { ToastService } from '../../../core/services/toast.service';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { MessageEducatifDTO } from '../models/agent.models';
import { catchError } from 'rxjs/operators';
import { of } from 'rxjs';

/**
 * 05-04 — Assistant éditorial IA (maquette f-05-04).
 *
 * Bouton POST /api/v1/chatbot/medecin/rediger-conseil (AGENT_SANTE).
 * Comportement :
 *  - Saisir le sujet → appel API "Générer un brouillon".
 *  - Afficher le brouillon généré dans un champ éditable (titre, catégorie, source, contenu).
 *  - Boutons "Enregistrer brouillon" / "Publier dans le RAG".
 *  - En cas d'indisponibilité backend : éditeur de brouillon local (demo).
 *  - Le brouillon est persisté localement (localStorage) tant que le backend
 *    n'expose pas de route de publication des conseils (V2, non montée).
 */
const DRAFT_KEY = 'safemama_editorial_draft';

interface SavedDraft {
  titre: string;
  categorie: string;
  source: string;
  contenu: string;
  publie: boolean;
  sujet: string;
}

@Component({
  selector: 'app-assistant-editorial',
  standalone: true,
  imports: [RouterLink, FormsModule, StatusBadgeComponent],
  template: `
    <header class="ae-head">
      <a routerLink="/agent" class="ae-back" aria-label="Retour au tableau de bord">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
        Tableau de bord
      </a>
      <div class="ae-title-block">
        <h2>Assistant éditorial IA</h2>
        <p>Génération de brouillons éducatifs à publication responsable.</p>
      </div>
      <app-status-badge tone="teal">POST · chatbot/medecin/rediger-conseil</app-status-badge>
    </header>

    <form class="ae-form sm-card" (submit)="generate(); $event.preventDefault()" aria-label="Saisir un sujet">
      <div class="ae-form__row">
        <div class="ae-field">
          <label class="sm-label" for="ae-sujet">Sujet du conseil</label>
          <input
            id="ae-sujet"
            class="sm-input"
            type="text"
            [(ngModel)]="sujet"
            name="sujet"
            placeholder="Ex : La vaccination BCG…"
            required
          />
          <p class="sm-hint">L'assistant proposera un brouillon à relire avant publication.</p>
        </div>
        <button type="submit" class="sm-btn sm-btn-teal ae-generate" [disabled]="loading() || !sujet.trim()">
          @if (loading()) {
            <span class="sm-spinner" aria-hidden="true"></span>
            Génération…
          } @else {
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/></svg>
            Générer le brouillon
          }
        </button>
      </div>
    </form>

    @if (brouillon(); as b) {
      <form class="ae-editor sm-card" (submit)="saveDraft(); $event.preventDefault()" aria-label="Éditer le brouillon">
        <h3 class="ae-editor__h">Brouillon — à relire avant publication</h3>

        <div class="ae-field">
          <label class="sm-label" for="ae-titre">Titre</label>
          <input id="ae-titre" class="sm-input" type="text" [(ngModel)]="titre" name="titre" />
        </div>

        <div class="ae-field-row">
          <div class="ae-field">
            <label class="sm-label" for="ae-categorie">Catégorie</label>
            <select id="ae-categorie" class="sm-select" [(ngModel)]="categorie" name="categorie">
              <option value="Allaitement">Allaitement</option>
              <option value="Grossesse">Grossesse</option>
              <option value="Nutrition">Nutrition</option>
              <option value="Vaccination">Vaccination</option>
            </select>
          </div>
          <div class="ae-field">
            <label class="sm-label" for="ae-source">Source officielle</label>
            <input id="ae-source" class="sm-input" type="text" [(ngModel)]="source" name="source" />
          </div>
        </div>

        <div class="ae-field">
          <label class="sm-label" for="ae-contenu">Contenu de la note éducative</label>
          <textarea
            id="ae-contenu"
            class="sm-textarea"
            rows="10"
            [(ngModel)]="contenu"
            name="contenu"
            placeholder="Rédigez la note éducative en langage clair…"
          ></textarea>
          <p class="sm-hint">Note : Information éducative — ne remplace pas un avis médical.</p>
        </div>

        <div class="ae-actions">
          <button type="button" class="sm-btn sm-btn-outline" (click)="saveDraft()">Enregistrer brouillon</button>
          <button type="button" class="sm-btn sm-btn-teal" (click)="publish()" [disabled]="submitting()">
            {{ submitting() ? 'Publication…' : 'Publier dans le RAG' }}
          </button>
        </div>

        @if (generationNote(); as note) {
          <p class="ae-note ae-note--honest" aria-live="polite">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.5h.01"/></svg>
            {{ note }}
          </p>
        }

        @if (publie()) {
          <p class="ae-note ae-note--honest">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
            Marqué « publié » en local — le backend n'expose pas encore l'endpoint de publication des conseils (V2 non monté). Relecture requise.
          </p>
        }
      </form>
    } @else {
      <div class="ae-empty sm-card">
        <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/></svg>
        <b>Saisissez un sujet pour générer un brouillon</b>
        <p>L'assistant vous proposera une première ébauche, éditable avant publication.</p>
      </div>
    }
  `,
  styles: `
    .ae-head {
      display: flex;
      align-items: center;
      gap: 16px;
      flex-wrap: wrap;
      margin-bottom: 16px;

      .ae-back {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 8px 14px;
        border-radius: 999px;
        background: #FFFFFF;
        border: 1px solid var(--sm-border);
        color: var(--sm-ink-soft);
        font-weight: 700;
        font-size: 13px;
        text-decoration: none;

        &:hover { background: var(--sm-teal-50); color: var(--sm-teal-dark); }
      }

      .ae-title-block {
        flex: 1;
        min-width: 0;

        h2 {
          margin: 0;
          font-size: 22px;
          font-weight: 800;
          letter-spacing: -0.01em;
          color: var(--sm-ink);
        }

        p {
          margin: 4px 0 0;
          color: var(--sm-muted);
          font-size: 14px;
        }
      }
    }

    .ae-form {
      padding: 18px 20px;

      &__row {
        display: grid;
        grid-template-columns: 1fr auto;
        gap: 14px;
        align-items: end;
      }
    }

    .ae-field {
      &__row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 14px;
      }

      select, input, textarea {
        margin-top: 6px;
      }
    }

    .ae-generate {
      align-self: flex-end;
      white-space: nowrap;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-height: 50px;
    }

    .ae-editor {
      margin-top: 16px;
      padding: 20px;

      &__h {
        margin: 0 0 14px;
        font-size: 15px;
        font-weight: 800;
        color: var(--sm-ink);
        border-bottom: 1px solid var(--sm-border);
        padding-bottom: 12px;
      }
    }

    .ae-field {
      margin-bottom: 12px;

      .sm-label { display: block; margin-bottom: 4px; }

      .sm-input, .sm-select, .sm-textarea {
        width: 100%;
        box-sizing: border-box;
        background: #FFFFFF;
      }

      textarea {
        resize: vertical;
        min-height: 160px;
      }
    }

    .ae-actions {
      display: flex;
      gap: 12px;
      justify-content: flex-end;
      margin-top: 16px;
      flex-wrap: wrap;
    }

    .ae-note {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 14px 0 0;
      padding: 10px 14px;
      background: var(--sm-emerald-soft);
      border-radius: var(--sm-radius-md);
      color: var(--sm-green-text);
      font-size: 13px;
      font-weight: 700;
      border: 1px solid var(--sm-green);
      line-height: 1.4;
    }

    .ae-note--honest {
      background: var(--sm-amber-bg);
      border-color: #FDE68A;
      color: var(--sm-amber-text);
    }

    .ae-empty {
      margin-top: 16px;
      padding: 36px 24px;
      text-align: center;
      color: var(--sm-muted);

      svg { color: var(--sm-teal-dark); margin-bottom: 12px; }
      b { display: block; font-size: 16px; color: var(--sm-ink); margin-bottom: 6px; }
      p { margin: 0; font-size: 14px; }
    }

    @media (max-width: 700px) {
      .ae-form__row {
        grid-template-columns: 1fr;
      }
      .ae-field__row {
        grid-template-columns: 1fr;
      }
      .ae-actions { justify-content: stretch; }
      .ae-actions .sm-btn { flex: 1; }
    }
  `,
})
export class AssistantEditorialComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly toast = inject(ToastService);

  protected sujet = '';
  protected readonly loading = signal(false);
  protected readonly submitting = signal(false);
  protected readonly publie = signal(false);

  // Champs du brouillon
  protected titre = '';
  protected categorie = 'Vaccination';
  protected source = 'PEV BF';
  protected contenu = '';

  // État de l'éditeur
  protected readonly brouillon = signal<string | null>(null);
  /** Id du brouillon enregistré côté backend (null si généré en mode exemple). */
  protected readonly brouillonId = signal<string | null>(null);
  /** Message honnête sobre du dernier cycle de génération. */
  protected readonly generationNote = signal<string | null>(null);

  private apiUrl = `${environment.apiBaseUrl}/api/v1/chatbot/medecin/rediger-conseil`;

  ngOnInit(): void {
    this.loadDraft();
  }

  protected generate(): void {
    const sujet = this.sujet.trim();
    if (!sujet) return;
    this.loading.set(true);
    this.publie.set(false);
    this.brouillonId.set(null);
    this.generationNote.set(null);

    const body = {
      prompt: sujet,
      sessionId: null,
    };

    this.http
      .post<MessageEducatifDTO>(this.apiUrl, body)
      .pipe(
        catchError(() => of(null as MessageEducatifDTO | null))
      )
      .subscribe((res) => {
        if (res && res.titre && res.contenu) {
          this.titre = res.titre;
          this.contenu = res.contenu;
          this.categorie = res.categorie ?? this.categorie;
          this.source = res.referenceSource ?? this.source;
          this.brouillon.set('draft');
          this.brouillonId.set(res.id ?? null);
          this.generationNote.set(
            res.id
              ? `Brouillon enregistré côté serveur (id ${res.id}) — publication non encore exposée par le backend (à relire avant publication).`
              : 'Brouillon renvoyé par le backend — publication non encore exposée (à relire avant publication).'
          );
          this.loading.set(false);
          this.persistDraft();
          this.toast.info('Brouillon généré — à relire avant publication.', 'Assistant éditorial');
          return;
        }
        // API indisponible : éditeur local avec note d'exemple
        this.titre = `${sujet.charAt(0).toUpperCase()}${sujet.slice(1)}`;
        this.contenu = `Brouillon d'exemple généré pour le sujet : « ${sujet} ». Information éducative — ne remplace pas un avis médical.`;
        this.brouillon.set('draft');
        this.brouillonId.set(null);
        this.generationNote.set(
          'Le serveur SafeMama n’a pas répondu — brouillon local en mode exemple.'
        );
        this.loading.set(false);
        this.persistDraft();
        this.toast.warning(
          'Le serveur SafeMama n’a pas répondu — brouillon local en mode exemple.',
          'Assistant éditorial'
        );
      });
  }

  protected saveDraft(): void {
    if (!this.titre.trim()) {
      this.toast.error('Le titre du conseil est requis avant l’enregistrement.', 'Enregistrement impossible');
      return;
    }
    this.publie.set(false);
    this.persistDraft();
    this.toast.success(
      'Brouillon enregistré localement — le backend ne persiste pas encore les éditions (régénération via « Générer »).',
      'Enregistrement'
    );
  }

  protected publish(): void {
    if (!this.titre.trim() || !this.contenu.trim()) {
      this.toast.error('Titre et contenu sont requis pour publier.', 'Publication impossible');
      return;
    }
    this.submitting.set(true);
    // Le backend safemama-api (V2) n'expose pas d'endpoint de publication des
    // conseils (aucune route /conseils publiés montée). Le marqueur « publié »
    // est donc un état local, honnête, persisté — non confirmé backend.
    setTimeout(() => {
      this.submitting.set(false);
      this.publie.set(true);
      this.persistDraft();
      this.toast.warning(
        'Marqué comme publié localement — la publication backend n’est pas encore exposée (V2 non monté). Relecture requise avant mise en ligne.',
        'Publication'
      );
    }, 300);
  }

  private loadDraft(): void {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const d = JSON.parse(raw) as SavedDraft;
      if (d?.titre && d?.contenu) {
        this.sujet = d.sujet ?? '';
        this.titre = d.titre;
        this.categorie = d.categorie ?? this.categorie;
        this.source = d.source ?? this.source;
        this.contenu = d.contenu;
        this.publie.set(!!d.publie);
        this.brouillon.set('draft');
      }
    } catch { /* ignore */ }
  }

  private persistDraft(): void {
    try {
      const d: SavedDraft = {
        titre: this.titre,
        categorie: this.categorie,
        source: this.source,
        contenu: this.contenu,
        publie: this.publie(),
        sujet: this.sujet,
      };
      localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
    } catch { /* ignore */ }
  }
}
