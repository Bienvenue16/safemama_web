import { Component, OnInit, inject, signal } from '@angular/core';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { ToastService } from '../../../core/services/toast.service';
import { AgentService } from '../services/agent.service';
import { Conseil } from '../models/agent.models';

/**
 * 05-05 — Gestion des conseils (maquette f-05-05).
 *
 * Toolbar (search + nouveau conseil) + table des conseils
 * (publiés + brouillons avec Publier / Modifier).
 *
 * Le backend expose GET /api/v1/conseils-educatifs (lecture) — chaque
 * conseil affiché vient de l'API, taggé honnêtement. La publication et la
 * suppression restent réservées à l'administrateur (backend).
 */
@Component({
  selector: 'app-agent-conseils-gestion',
  standalone: true,
  imports: [StatusBadgeComponent],
  template: `
    <header class="ag-head">
      <div>
        <h2>Gestion des conseils</h2>
        <p>Relecture, édition et publication des brouillons validés.</p>
      </div>
      @if (loading()) {
        <app-status-badge tone="teal">Chargement…</app-status-badge>
      } @else if (loadError()) {
        <app-status-badge tone="amber">Backend indisponible</app-status-badge>
      } @else {
        <app-status-badge tone="emerald" [dot]="true">Réel · backend</app-status-badge>
      }
      <button class="sm-btn sm-btn-teal" type="button" (click)="onNew()">+ Nouveau conseil</button>
    </header>

    <p class="ag-real-note">
      Lecture réelle de la bibliothèque (<code>GET /api/v1/conseils-educatifs</code>) — la publication reste réservée à l’administrateur (backend).
    </p>

    <div class="ag-search">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4-4"/></svg>
      <input
        class="ag-search__input"
        type="search"
        [value]="query()"
        (input)="setQuery($any($event.target).value)"
        placeholder="Rechercher un conseil…"
        aria-label="Rechercher un conseil"
      />
    </div>

    <div class="ag-table-wrap sm-table-wrap">
      <table class="sm-table" aria-label="Liste des conseils">
        <thead>
          <tr>
            <th>Conseil</th>
            <th>Catégorie</th>
            <th>Source</th>
            <th>Statut</th>
            <th>Publié</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          @for (c of filtered(); track c.id) {
            <tr>
              <td>
                <div class="ag-cell">
                  <b>{{ c.titre }}</b>
                  <span>{{ c.medecinAuteur }}</span>
                </div>
              </td>
              <td>{{ c.categorie }}</td>
              <td>{{ c.source }}</td>
              <td>
                @if (c.publie) {
                  <app-status-badge tone="green" [dot]="true">Publié</app-status-badge>
                } @else {
                  <app-status-badge tone="amber" [dot]="true">Brouillon</app-status-badge>
                }
              </td>
              <td>{{ c.datePublication }}</td>
              <td>
                @if (!c.publie) {
                  <div class="ag-actions">
                    <button class="sm-btn sm-btn-teal ag-btn-sm" type="button" (click)="publishOne(c)">Publier</button>
                    <button class="sm-btn sm-btn-outline ag-btn-sm" type="button" (click)="editOne(c)">Modifier</button>
                  </div>
                } @else {
                  <button class="ag-view ag-view--btn" type="button" (click)="openDetail(c)" [attr.aria-label]="'Voir ' + c.titre">
                    Voir →
                  </button>
                }
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>

    @if (loadError()) {
      <div class="ag-empty">
        <p>{{ loadError() }}</p>
      </div>
    } @else if (!filtered().length && !loading()) {
      <div class="ag-empty">
        <p>Aucun conseil ne correspond à votre recherche.</p>
        <button class="sm-btn sm-btn-ghost" type="button" (click)="reset()">Réinitialiser</button>
      </div>
    }

    @if (detail(); as c) {
      <div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="conseil-detail-title">
        <div class="modal-card">
          <header class="modal-head">
            <div>
              <h3 id="conseil-detail-title">{{ c.titre }}</h3>
              <p>{{ c.categorie }} · {{ c.source }}</p>
            </div>
            <button class="modal-close" type="button" (click)="closeDetail()" aria-label="Fermer">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
            </button>
          </header>
          <div class="modal-body">
            <dl class="ag-detail-dl">
              <div><dt>Auteur</dt><dd>{{ c.medecinAuteur }}</dd></div>
              <div><dt>Source</dt><dd>{{ c.source }}</dd></div>
              <div><dt>Publication</dt><dd>{{ c.datePublication }}</dd></div>
              <div><dt>Statut</dt><dd>
                @if (c.publie) { <app-status-badge tone="green" [dot]="true">Publié</app-status-badge> } @else { <app-status-badge tone="amber" [dot]="true">Brouillon</app-status-badge> }
              </dd></div>
            <div><dt>État</dt><dd>Réel — backend</dd></div>
            </dl>
          </div>
          <footer class="modal-actions">
            <button class="sm-btn sm-btn-outline" type="button" (click)="closeDetail()">Fermer</button>
            @if (!c.publie) {
              <button class="sm-btn sm-btn-teal" type="button" (click)="publishFromDetail()">Publier (réservé admin)</button>
            }
          </footer>
        </div>
      </div>
    }
  `,
  styles: `
    .ag-head {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
      margin-bottom: 16px;

      h2 {
        margin: 0;
        font-size: 22px;
        font-weight: 800;
        letter-spacing: -0.01em;
        color: var(--sm-ink);
      }

      p {
        margin: 6px 0 0;
        color: var(--sm-muted);
        font-size: 14px;
      }
    }

    .ag-real-note {
      margin: 0 0 14px;
      padding: 12px 16px;
      background: var(--sm-amber-bg);
      border: 1px solid #FDE68A;
      border-radius: var(--sm-radius-md);
      color: var(--sm-amber-text);
      font-size: 12.5px;
      font-weight: 600;
      line-height: 1.5;
    }

    .ag-search {
      display: flex;
      align-items: center;
      gap: 10px;
      background: #FFFFFF;
      border: 1px solid var(--sm-border);
      border-radius: var(--sm-radius-md);
      padding: 12px 16px;
      box-shadow: var(--sm-shadow-card);

      svg { color: var(--sm-muted); }

      &__input {
        flex: 1;
        min-width: 0;
        border: 0;
        outline: none;
        background: transparent;
        font-size: 15px;
        color: var(--sm-ink);
        padding: 4px 0;

        &::placeholder { color: #94A3B8; }
      }
    }

    .ag-table-wrap {
      margin-top: 16px;
      background: #FFFFFF;
      border-radius: var(--sm-radius-lg);
    }

    .ag-cell {
      b { display: block; color: var(--sm-ink); font-size: 14px; line-height: 1.35; }
      span { display: block; font-size: 12px; color: var(--sm-muted); margin-top: 4px; }
    }

    .ag-actions {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }

    .ag-btn-sm {
      min-height: 36px;
      padding: 8px 14px;
      font-size: 12px;
    }

    .ag-view {
      font-weight: 700;
      color: var(--sm-teal-dark);
      text-decoration: none;
      white-space: nowrap;

      &:hover { text-decoration: underline; }
    }

    .ag-empty {
      text-align: center;
      padding: 32px 24px;
      margin-top: 12px;
      background: #FFFFFF;
      border-radius: var(--sm-radius-md);
      border: 1px dashed var(--sm-border-strong);

      p { color: var(--sm-muted); margin: 0 0 12px; }
    }

    .ag-view--btn {
      background: transparent;
      border: 0;
      padding: 0;
      cursor: pointer;
      font-family: inherit;
      font-size: inherit;
    }

    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.45);
      display: grid;
      place-items: center;
      padding: 20px;
      z-index: 1000;
      animation: ag-fade 0.15s ease;
    }

    @keyframes ag-fade { from { opacity: 0; } to { opacity: 1; } }

    .modal-card {
      background: #FFFFFF;
      border-radius: var(--sm-radius-lg);
      box-shadow: 0 24px 60px rgba(15, 23, 42, 0.25);
      width: min(520px, 100%);
      max-height: calc(100vh - 40px);
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }

    .modal-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16px;
      padding: 18px 22px 12px;
      border-bottom: 1px solid var(--sm-border);

      h3 { margin: 0; font-size: 17px; font-weight: 800; color: var(--sm-ink); line-height: 1.3; }
      p { margin: 4px 0 0; font-size: 12.5px; color: var(--sm-muted); }
    }

    .modal-close {
      border: 0;
      background: transparent;
      color: var(--sm-muted);
      cursor: pointer;
      padding: 6px;
      border-radius: 8px;

      &:hover { background: var(--sm-teal-50); color: var(--sm-ink); }
    }

    .modal-body { padding: 16px 22px; overflow-y: auto; }

    .ag-detail-dl {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px 18px;
      margin: 0;

      div { display: flex; flex-direction: column; gap: 4px; }
      dt { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--sm-muted); }
      dd { margin: 0; font-size: 13px; font-weight: 700; color: var(--sm-ink); }
    }

    .ag-detail-note {
      margin: 14px 0 0;
      padding: 10px 14px;
      background: var(--sm-amber-bg);
      border: 1px solid #FDE68A;
      border-radius: var(--sm-radius-md);
      color: var(--sm-amber-text);
      font-size: 12px;
      font-weight: 600;
    }

    .modal-actions {
      display: flex;
      justify-content: flex-end;
      gap: 12px;
      padding: 14px 22px;
      border-top: 1px solid var(--sm-border);
    }
  `,
})
export class AgentConseilsGestionComponent implements OnInit {
  private readonly agentService = inject(AgentService);
  private readonly toast = inject(ToastService);

  protected readonly conseils = signal<Conseil[]>([]);
  protected readonly query = signal('');
  protected readonly detail = signal<Conseil | null>(null);
  protected readonly loading = signal(false);
  protected readonly loadError = signal<string | null>(null);

  protected readonly filtered = () => {
    const q = this.query().trim().toLowerCase();
    return this.conseils().filter((c) => {
      if (!q) return true;
      return (
        c.titre.toLowerCase().includes(q) ||
        c.categorie.toLowerCase().includes(q) ||
        c.source.toLowerCase().includes(q) ||
        c.medecinAuteur.toLowerCase().includes(q)
      );
    });
  };

  ngOnInit(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.agentService.listConseils().subscribe({
      next: (list) => {
        this.conseils.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.conseils.set([]);
        this.loading.set(false);
        this.loadError.set('Impossible de charger les conseils — vérifiez le backend.');
      },
    });
  }

  protected setQuery(v: string): void {
    this.query.set(v);
  }

  protected reset(): void {
    this.query.set('');
  }

  protected publishOne(c: Conseil): void {
    this.toast.warning(
      `Publication de « ${c.titre} » réservée à l’administrateur — endpoint backend indisponible pour un agent.`,
      'Publication'
    );
  }

  protected editOne(c: Conseil): void {
    this.toast.info(
      `Modification de « ${c.titre} » — passez par l’assistant éditorial (05-04) pour générer une nouvelle version.`,
      'Modifier'
    );
  }

  protected onNew(): void {
    this.toast.info(
      "L'assistant éditorial (05-04) permet de générer un nouveau brouillon. L'agent — lecture seule.",
      'Nouveau conseil'
    );
  }

  protected openDetail(c: Conseil): void { this.detail.set(c); }

  protected closeDetail(): void { this.detail.set(null); }

  protected publishFromDetail(): void {
    const d = this.detail();
    if (d) this.publishOne(d);
  }

}
