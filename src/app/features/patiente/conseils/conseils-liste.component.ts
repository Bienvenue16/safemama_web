import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { ConseilsService } from '../services/conseils.service';
import { ConseilEducatif } from '../models/patiente.models';

/**
 * 03-08 — Bibliothèque des conseils validés (maquette f-03-08).
 *
 * Recherche + filtres (Allaitement / Grossesse / Nutrition / Vaccination).
 * Affiche un jeu de données dérivent de la bibliothèque validée.
 */
@Component({
  selector: 'app-conseils-liste',
  standalone: true,
  imports: [RouterLink, StatusBadgeComponent],
  template: `
    <header class="cl-head">
      <h2 class="cl-title">Bibliothèque des conseils validés</h2>
      <p class="cl-sub">Allaitement, grossesse, nutrition et vaccination PEV — guides OMS/UNICEF.</p>
    </header>

    <form class="cl-search" (submit)="$event.preventDefault()" role="search" aria-label="Rechercher un conseil">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4-4"/></svg>
      <input
        type="search"
        class="cl-search__input"
        placeholder="Rechercher un conseil…"
        [value]="query()"
        (input)="setQuery($any($event.target).value)"
        aria-label="Rechercher un conseil"
      />
    </form>

    <div class="sm-chips cl-filter" role="group" aria-label="Filtrer par catégorie">
      @for (cat of FILTERS; track cat) {
        <button
          class="sm-chip"
          [class.active]="filter() === cat"
          type="button"
          (click)="setFilter(cat)"
          [attr.aria-pressed]="filter() === cat"
        >{{ cat }}</button>
      }
    </div>

    @if (loading()) {
      <div class="sm-card cl-empty">
        <p>Chargement des conseils…</p>
      </div>
    } @else if (loadError()) {
      <div class="sm-card cl-empty">
        <p>{{ loadError() }}</p>
        <button class="sm-btn sm-btn-ghost" type="button" (click)="ngOnInit()">Réessayer</button>
      </div>
    } @else if (filtered().length) {
      <div class="cl-grid">
        @for (conseil of filtered(); track conseil.id) {
          <a
            class="sm-card cl-card"
            [routerLink]="['/patiente/conseils', conseil.id]"
            [attr.aria-label]="'Lire le conseil : ' + conseil.titre"
          >
            <div class="cl-card__body">
              <div class="cl-card__meta">
                <app-status-badge tone="teal">{{ conseil.categorie }}</app-status-badge>
              </div>
              <b>{{ conseil.titre }}</b>
              <span class="cl-card__source">{{ conseil.source }} · {{ conseil.datePublication }}</span>
            </div>
          </a>
        }
      </div>
    } @else {
      <div class="sm-card cl-empty">
        <p>Aucun conseil ne correspond à votre recherche.</p>
        <button class="sm-btn sm-btn-ghost" type="button" (click)="reset()">Réinitialiser les filtres</button>
      </div>
    }
  `,
  styles: `
    .cl-head {
      margin-bottom: 16px;

      .cl-title {
        margin: 0;
        font-size: 22px;
        font-weight: 800;
        color: var(--sm-ink);
        letter-spacing: -0.01em;
      }

      .cl-sub {
        margin: 6px 0 0;
        color: var(--sm-muted);
        font-size: 14px;
      }
    }

    .cl-search {
      display: flex;
      align-items: center;
      gap: 10px;
      background: #FFFFFF;
      border: 1px solid var(--sm-border);
      border-radius: var(--sm-radius-md);
      padding: 12px 16px;
      box-shadow: var(--sm-shadow-card);

      svg {
        color: var(--sm-muted);
        flex-shrink: 0;
      }

      &__input {
        flex: 1;
        min-width: 0;
        border: 0;
        outline: none;
        background: transparent;
        font-size: 15px;
        color: var(--sm-ink);
        padding: 4px 0;

        &::placeholder {
          color: #94A3B8;
        }
      }
    }

    .cl-filter {
      margin-top: 12px;
      flex-wrap: wrap;
    }

    .cl-grid {
      margin-top: 16px;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
      gap: 14px;
    }

    .cl-card {
      display: flex;
      flex-direction: column;
      padding: 0;
      overflow: hidden;
      text-decoration: none;
      color: inherit;
      transition: transform 0.15s ease, box-shadow 0.15s ease;

      &:hover {
        transform: translateY(-2px);
        box-shadow: var(--sm-shadow-elevated);
      }
    }

    .cl-card__thumb {
      width: 100%;
      height: 120px;
      object-fit: cover;
      background: linear-gradient(120deg, var(--sm-teal-50), var(--sm-teal-light));
    }

    .cl-card__body {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 14px 16px 16px;

      b {
        font-size: 15px;
        color: var(--sm-ink);
        line-height: 1.35;
      }
    }

    .cl-card__meta {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .cl-demo {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--sm-amber-text);
      background: var(--sm-amber-bg);
      padding: 3px 8px;
      border-radius: 4px;
    }

    .cl-card__source {
      font-size: 12px;
      color: var(--sm-muted);
    }

    .cl-empty {
      text-align: center;
      padding: 36px 24px;

      p {
        margin: 0 0 14px;
        color: var(--sm-ink-soft);
        font-size: 15px;
      }
    }

    @media (max-width: 560px) {
      .cl-grid {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class ConseilsListeComponent implements OnInit {
  private readonly conseilsService = inject(ConseilsService);

  protected readonly FILTERS = ['Tout', 'Allaitement', 'Grossesse', 'Nutrition', 'Vaccination'];

  protected readonly conseils = signal<ConseilEducatif[]>([]);
  protected readonly loading = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly query = signal('');
  protected readonly filter = signal<string>('Tout');

  protected readonly filtered = computed(() => {
    const cat = this.filter();
    const q = this.query().trim().toLowerCase();
    return this.conseils().filter((c) => {
      const matchesCat = cat === 'Tout' || c.categorie.toLowerCase() === cat.toLowerCase();
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        c.titre.toLowerCase().includes(q) ||
        c.source.toLowerCase().includes(q) ||
        c.categorie.toLowerCase().includes(q)
      );
    });
  });

  ngOnInit(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.conseilsService.list().subscribe({
      next: (list) => {
        this.conseils.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.conseils.set([]);
        this.loading.set(false);
        this.loadError.set(
          'Impossible de charger les conseils — vérifiez que le backend est démarré et que vous êtes authentifié.'
        );
      },
    });
  }

  protected setQuery(value: string): void {
    this.query.set(value);
  }

  protected setFilter(category: string): void {
    this.filter.set(category);
  }

  protected reset(): void {
    this.query.set('');
    this.filter.set('Tout');
  }
}
