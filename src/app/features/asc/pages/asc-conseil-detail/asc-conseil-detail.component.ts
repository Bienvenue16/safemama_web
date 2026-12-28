import { Component, OnInit, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { ToastService } from '../../../../core/services/toast.service';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { ConseilEducatifPublic } from '../../models/asc.models';
import { AscApiService } from '../../services/asc-api.service';

@Component({
  selector: 'app-asc-conseil-detail',
  standalone: true,
  imports: [RouterLink, StatusBadgeComponent],
  template: `
    <div class="top-nav">
      <a routerLink="/asc/conseils" class="sm-btn sm-btn-ghost sm-btn-sm">
        ← Retour aux conseils
      </a>
      <app-status-badge tone="amber">Lecture seule</app-status-badge>
    </div>

    @if (loading()) {
      <div class="sm-card state-row">
        <span class="sm-spinner" aria-hidden="true"></span>
        <span>Chargement du conseil...</span>
      </div>
    } @else if (!conseil()) {
      <div class="sm-card empty-box">
        <h1>Conseil introuvable</h1>
        <p>Ce conseil n'existe pas ou n'est pas encore publié.</p>
        <a routerLink="/asc/conseils" class="sm-btn sm-btn-teal sm-btn-sm">
          Revenir à la bibliothèque
        </a>
      </div>
    } @else {
      @let item = conseil()!;
      <article class="sm-card detail-card">
        <div class="hero-media">
          <img [src]="photoForCategory(item.categorie)" [alt]="item.titre" />
        </div>

        <div class="badges-row">
          <app-status-badge tone="teal">{{ item.categorie }}</app-status-badge>
          <app-status-badge tone="green" [dot]="true">Validé par les médecins</app-status-badge>
          @if (item.referenceSource) {
            <app-status-badge tone="emerald">{{ item.referenceSource }}</app-status-badge>
          }
        </div>

        <h1>{{ item.titre }}</h1>

        @if (item.datePublication) {
          <p class="pub-date">Publié le {{ formatDate(item.datePublication) }}</p>
        }

        <div class="detail-content">{{ item.contenu }}</div>

        <div class="sm-alert sm-alert-info medical-note">
          <span>
            Information éducative - ne remplace pas un avis médical. En cas de signe de danger (saignements, forte fièvre, douleurs intenses), orientez immédiatement vers le CSPS ou appelez le <strong>112</strong>.
          </span>
        </div>
      </article>
    }
  `,
  styles: `
    .top-nav {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      margin-bottom: 16px;
    }

    .state-row {
      display: flex;
      align-items: center;
      gap: 10px;
      color: var(--sm-muted);
    }

    .empty-box {
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;

      h1 {
        margin: 0;
        font-size: 22px;
        color: var(--sm-emerald);
      }

      p {
        margin: 0;
        color: var(--sm-muted);
      }
    }

    .detail-card {
      display: flex;
      flex-direction: column;
      gap: 16px;

      h1 {
        margin: 0;
        font-size: clamp(22px, 2.6vw, 28px);
        color: var(--sm-emerald);
      }
    }

    .hero-media {
      width: 100%;
      height: 280px;
      border-radius: 14px;
      overflow: hidden;
      background: var(--sm-teal-light);

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: center 28%;
      }
    }

    .badges-row {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .pub-date {
      margin: -8px 0 0;
      font-size: 13px;
      color: var(--sm-muted);
    }

    .detail-content {
      font-size: 15px;
      line-height: 1.65;
      color: var(--sm-ink);
      white-space: pre-line;
    }

    .medical-note {
      margin-top: 6px;
    }

    @media (max-width: 640px) {
      .hero-media {
        height: 200px;
      }
    }
  `,
})
export class AscConseilDetailComponent implements OnInit {
  private readonly ascApi = inject(AscApiService);
  private readonly authService = inject(AuthService);
  private readonly toast = inject(ToastService);

  readonly id = input.required<string>();
  protected readonly conseil = signal<ConseilEducatifPublic | null>(null);
  protected readonly loading = signal(false);

  ngOnInit(): void {
    this.loading.set(true);
    this.ascApi
      .listerConseilsPublies()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (list) => {
          const found = list.find((c) => c.id === this.id()) ?? null;
          this.conseil.set(found);
        },
        error: (err: unknown) => this.toast.error(this.authService.parseError(err).message),
      });
  }

  protected photoForCategory(category: string): string {
    const norm = category.toLowerCase();
    if (norm.includes('allait')) return 'assets/photos/big_17079811.jpg';
    if (norm.includes('nutri')) return 'assets/photos/big_39916901.jpg';
    if (norm.includes('vaccin')) return 'assets/photos/big_20471645.jpg';
    return 'assets/photos/b27175921.jpg';
  }

  protected formatDate(iso: string): string {
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date(iso));
  }
}
