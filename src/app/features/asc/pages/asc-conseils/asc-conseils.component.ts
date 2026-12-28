import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { ToastService } from '../../../../core/services/toast.service';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { ConseilEducatifPublic } from '../../models/asc.models';
import { AscApiService } from '../../services/asc-api.service';

@Component({
  selector: 'app-asc-conseils',
  standalone: true,
  imports: [FormsModule, RouterLink, StatusBadgeComponent],
  template: `
    <section class="head-block">
      <h1>Bibliothèque des conseils validés</h1>
      <p>Supports éducatifs validés pour accompagner les familles au village</p>
    </section>

    <div class="sm-alert sm-alert-warning readonly-banner" role="note">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="3" y="11" width="18" height="11" rx="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
      <div>
        <strong>Lecture seule - validé par les médecins</strong>
        <span>Aucune action d'édition n'est disponible pour votre rôle.</span>
      </div>
    </div>

    <section class="toolbar">
      <div class="sm-chips" role="group" aria-label="Filtrer par catégorie">
        <button type="button" class="sm-chip" [class.active]="selectedCategory() === ''" (click)="selectedCategory.set('')">
          Toutes
        </button>
        @for (cat of categories(); track cat) {
          <button type="button" class="sm-chip" [class.active]="selectedCategory() === cat" (click)="selectedCategory.set(cat)">
            {{ cat }}
          </button>
        }
      </div>

      <input
        type="search"
        class="sm-input search-box"
        aria-label="Rechercher un conseil"
        placeholder="Rechercher un thème..."
        [ngModel]="searchTerm()"
        (ngModelChange)="searchTerm.set($event)"
      />
    </section>

    @if (loading()) {
      <div class="sm-card state-row">
        <span class="sm-spinner" aria-hidden="true"></span>
        <span>Chargement des conseils validés...</span>
      </div>
    } @else if (endpointUnavailable()) {
      <div class="sm-alert sm-alert-info">
        <div>
          <strong>Bibliothèque en attente d'activation côté serveur</strong>
          <span>La route /api/v1/conseils-educatifs n'est pas encore exposée par l'API.</span>
        </div>
      </div>
    } @else if (filteredConseils().length === 0) {
      <div class="sm-card empty-box">
        <p>Aucun conseil publié disponible pour ce filtre.</p>
      </div>
    } @else {
      <div class="cards-grid">
        @for (item of filteredConseils(); track item.id) {
          <article class="conseil-card">
            <div class="card-media">
              <img [src]="photoForCategory(item.categorie)" [alt]="item.titre" loading="lazy" />
            </div>

            <div class="card-body">
              <div class="badges-row">
                <app-status-badge tone="teal">{{ item.categorie }}</app-status-badge>
                <app-status-badge tone="green" [dot]="true">Validé</app-status-badge>
              </div>

              <h2>{{ item.titre }}</h2>
              <p class="excerpt">{{ excerpt(item.contenu) }}</p>

              @if (item.referenceSource) {
                <p class="source">Source : {{ item.referenceSource }}</p>
              }

              <a [routerLink]="['/asc/conseils', item.id]" class="sm-btn sm-btn-outline-teal sm-btn-sm sm-btn-block">
                Consulter la fiche
              </a>
            </div>
          </article>
        }
      </div>
    }
  `,
  styles: `
    .head-block {
      margin-bottom: 16px;

      h1 {
        margin: 0;
        font-size: clamp(22px, 2.5vw, 28px);
        color: var(--sm-emerald);
      }

      p {
        margin: 4px 0 0;
        color: var(--sm-muted);
      }
    }

    .readonly-banner {
      margin-bottom: 18px;
      align-items: center;

      svg {
        flex-shrink: 0;
      }
    }

    .toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 18px;
    }

    .search-box {
      width: 250px;
    }

    .state-row {
      display: flex;
      align-items: center;
      gap: 10px;
      color: var(--sm-muted);
    }

    .empty-box {
      text-align: center;
      color: var(--sm-muted);
    }

    .cards-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
    }

    .conseil-card {
      background: #ffffff;
      border: 1px solid var(--sm-border);
      border-radius: 16px;
      overflow: hidden;
      box-shadow: var(--sm-shadow-card);
      display: flex;
      flex-direction: column;
    }

    .card-media {
      height: 170px;
      background: var(--sm-teal-light);
      overflow: hidden;

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: center 28%;
      }
    }

    .card-body {
      padding: 16px 18px 18px;
      display: flex;
      flex-direction: column;
      flex: 1;
      gap: 10px;

      h2 {
        margin: 0;
        font-size: 17px;
        color: var(--sm-ink);
      }
    }

    .badges-row {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .excerpt {
      margin: 0;
      font-size: 14px;
      color: var(--sm-ink-soft);
      flex: 1;
    }

    .source {
      margin: 0;
      font-size: 12px;
      font-weight: 600;
      color: var(--sm-teal-dark);
    }

    @media (max-width: 720px) {
      .cards-grid {
        grid-template-columns: 1fr;
      }
      .search-box {
        width: 100%;
      }
    }
  `,
})
export class AscConseilsComponent implements OnInit {
  private readonly ascApi = inject(AscApiService);
  private readonly authService = inject(AuthService);
  private readonly toast = inject(ToastService);

  protected readonly conseils = signal<ConseilEducatifPublic[]>([]);
  protected readonly loading = signal(false);
  protected readonly endpointUnavailable = signal(false);
  protected readonly selectedCategory = signal('');
  protected readonly searchTerm = signal('');

  protected readonly categories = computed(() => {
    const set = new Set(this.conseils().map((c) => c.categorie).filter(Boolean));
    return Array.from(set).sort();
  });

  protected readonly filteredConseils = computed(() => {
    const cat = this.selectedCategory().toLowerCase();
    const q = this.searchTerm().trim().toLowerCase();
    return this.conseils().filter((c) => {
      if (cat && c.categorie.toLowerCase() !== cat) return false;
      if (q && !c.titre.toLowerCase().includes(q) && !c.contenu.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  });

  ngOnInit(): void {
    this.loading.set(true);
    this.endpointUnavailable.set(false);
    this.ascApi
      .listerConseilsPublies()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (list) => this.conseils.set(list),
        error: (err: unknown) => {
          const parsed = this.authService.parseError(err);
          if (parsed.status === 404) {
            this.endpointUnavailable.set(true);
            return;
          }
          this.toast.error(parsed.message);
        },
      });
  }

  protected excerpt(text: string): string {
    return text.length > 150 ? `${text.slice(0, 147)}...` : text;
  }

  protected photoForCategory(category: string): string {
    const norm = category.toLowerCase();
    if (norm.includes('allait')) return 'assets/photos/big_17079811.jpg';
    if (norm.includes('nutri')) return 'assets/photos/big_39916901.jpg';
    if (norm.includes('vaccin')) return 'assets/photos/big_20471645.jpg';
    return 'assets/photos/b27175921.jpg';
  }
}
