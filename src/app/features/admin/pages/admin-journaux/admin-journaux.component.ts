import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { ToastService } from '../../../../core/services/toast.service';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { JournalAcces, TYPE_EVENEMENT_LABELS } from '../../models/admin.models';
import { AdminApiService } from '../../services/admin-api.service';

@Component({
  selector: 'app-admin-journaux',
  standalone: true,
  imports: [FormsModule, StatusBadgeComponent],
  template: `
    <section class="sm-page-header">
      <h1>Journal des accès</h1>
      <p>Traçabilité des connexions, révocations et actions d'administration</p>
    </section>

    <section class="sm-card">
      <div class="toolbar">
        <div class="toolbar-filters">
          <div class="filter-inline">
            <label class="sm-label" for="j-uid">ID utilisateur</label>
            <input
              id="j-uid"
              type="number"
              min="1"
              class="sm-input uid-input"
              placeholder="Tous"
              [(ngModel)]="utilisateurIdFilter"
            />
          </div>

          <div class="filter-inline">
            <label class="sm-label" for="j-size">Par page</label>
            <select id="j-size" class="sm-select size-select" [(ngModel)]="pageSize" (ngModelChange)="rechercher()">
              <option [ngValue]="10">10</option>
              <option [ngValue]="20">20</option>
              <option [ngValue]="50">50</option>
            </select>
          </div>

          <button type="button" class="sm-btn sm-btn-primary sm-btn-sm" (click)="rechercher()">
            Filtrer
          </button>
          <button type="button" class="sm-btn sm-btn-ghost sm-btn-sm" (click)="reinitialiser()">
            Actualiser
          </button>
        </div>

        <span class="total-count">{{ totalElements() }} événement(s)</span>
      </div>

      @if (loading()) {
        <div class="state-row">
          <span class="sm-spinner" aria-hidden="true"></span>
          <span>Chargement du journal...</span>
        </div>
      } @else if (entries().length === 0) {
        <p class="empty-msg">Aucun événement trouvé.</p>
      } @else {
        <div class="sm-table-wrap">
          <table class="sm-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Événement</th>
                <th>Résultat</th>
                <th>Identifiant / ID</th>
                <th>Adresse IP</th>
                <th>Détails</th>
              </tr>
            </thead>
            <tbody>
              @for (item of entries(); track item.id) {
                <tr>
                  <td class="nowrap">{{ formatDate(item.dateEvenement) }}</td>
                  <td><strong>{{ eventLabel(item.typeEvenement) }}</strong></td>
                  <td>
                    <app-status-badge [tone]="item.succes ? 'green' : 'red'" [dot]="true">
                      {{ item.succes ? 'Succès' : 'Échec' }}
                    </app-status-badge>
                  </td>
                  <td>
                    <div>{{ item.identifiantTente ?? '-' }}</div>
                    @if (item.utilisateurId) {
                      <div class="cell-sub">Utilisateur #{{ item.utilisateurId }}</div>
                    }
                  </td>
                  <td class="nowrap">{{ item.adresseIp ?? '-' }}</td>
                  <td>{{ item.details ?? '-' }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <div class="pagination">
          <button
            type="button"
            class="sm-btn sm-btn-ghost sm-btn-sm"
            [disabled]="currentPage() <= 0"
            (click)="allerPage(currentPage() - 1)"
          >
            ← Précédent
          </button>
          <span class="page-info">
            Page {{ currentPage() + 1 }} / {{ Math.max(totalPages(), 1) }}
          </span>
          <button
            type="button"
            class="sm-btn sm-btn-ghost sm-btn-sm"
            [disabled]="currentPage() + 1 >= totalPages()"
            (click)="allerPage(currentPage() + 1)"
          >
            Suivant →
          </button>
        </div>
      }
    </section>
  `,
  styles: `
    .toolbar {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      flex-wrap: wrap;
      gap: 14px;
      margin-bottom: 16px;
    }

    .toolbar-filters {
      display: flex;
      align-items: flex-end;
      flex-wrap: wrap;
      gap: 10px;
    }

    .filter-inline {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .uid-input {
      width: 140px;
    }

    .size-select {
      width: 96px;
    }

    .total-count {
      font-size: 13px;
      font-weight: 700;
      color: var(--sm-emerald);
    }

    .state-row {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 20px 0;
      color: var(--sm-muted);
    }

    .empty-msg {
      margin: 18px 0;
      color: var(--sm-muted);
      text-align: center;
    }

    .nowrap {
      white-space: nowrap;
    }

    .cell-sub {
      font-size: 12px;
      color: var(--sm-muted);
    }

    .pagination {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 16px;
      padding-top: 14px;
      border-top: 1px solid var(--sm-border);
    }

    .page-info {
      font-size: 13px;
      font-weight: 600;
      color: var(--sm-ink-soft);
    }
  `,
})
export class AdminJournauxComponent implements OnInit {
  private readonly adminApi = inject(AdminApiService);
  private readonly authService = inject(AuthService);
  private readonly toast = inject(ToastService);

  protected readonly Math = Math;
  protected readonly entries = signal<JournalAcces[]>([]);
  protected readonly loading = signal(false);
  protected readonly currentPage = signal(0);
  protected readonly totalPages = signal(0);
  protected readonly totalElements = signal(0);

  protected utilisateurIdFilter: number | null = null;
  protected pageSize = 20;

  ngOnInit(): void {
    this.chargerPage(0);
  }

  protected rechercher(): void {
    this.chargerPage(0);
  }

  protected reinitialiser(): void {
    this.utilisateurIdFilter = null;
    this.chargerPage(0);
  }

  protected allerPage(page: number): void {
    if (page < 0 || (this.totalPages() > 0 && page >= this.totalPages())) {
      return;
    }
    this.chargerPage(page);
  }

  private chargerPage(page: number): void {
    this.loading.set(true);
    this.adminApi
      .consulterJournaux(this.utilisateurIdFilter, page, this.pageSize)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.entries.set(res.content);
          this.currentPage.set(res.page.number);
          this.totalPages.set(res.page.totalPages);
          this.totalElements.set(res.page.totalElements);
        },
        error: (err: unknown) => this.toast.error(this.authService.parseError(err).message),
      });
  }

  protected eventLabel(code: JournalAcces['typeEvenement']): string {
    return TYPE_EVENEMENT_LABELS[code] ?? code;
  }

  protected formatDate(iso: string): string {
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  }
}
