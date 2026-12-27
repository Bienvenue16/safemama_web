import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ROLE_SHORT_LABELS } from '../../../core/models/auth.models';
import { AuthService } from '../../../core/services/auth.service';
import { StatusBadgeComponent } from '../../components/status-badge/status-badge.component';
import { FooterComponent } from '../footer/footer.component';

interface WebNavItem {
  label: string;
  route: string;
  exact?: boolean;
  icon: 'home' | 'calendar' | 'chat' | 'book' | 'csps' | 'phone';
}

const PATIENTE_NAV: WebNavItem[] = [
  { label: 'Accueil', route: '/patiente', exact: true, icon: 'home' },
  { label: 'Mon suivi', route: '/patiente/suivi', icon: 'calendar' },
  { label: 'Assistant', route: '/patiente/chatbot', icon: 'chat' },
  { label: 'Conseils', route: '/patiente/conseils', icon: 'book' },
  { label: 'Mon CSPS', route: '/patiente/csps', icon: 'csps' },
];

const ASC_NAV: WebNavItem[] = [
  { label: 'Accueil ASC', route: '/asc', exact: true, icon: 'home' },
  { label: 'Relances', route: '/asc/relances', icon: 'phone' },
  { label: 'Conseils validés', route: '/asc/conseils', icon: 'book' },
];

@Component({
  selector: 'app-web-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, StatusBadgeComponent, FooterComponent],
  template: `
    <a class="skip-link" href="#main-content">Aller au contenu principal</a>

    <div class="web-page">
      <div class="sm-signature-bar" aria-hidden="true"></div>

      <header class="web-header">
        <div class="web-header__inner">
          <div class="web-brand">
            <img
              src="assets/logo/logo_safemama_blanc.png"
              alt="Logo SafeMama.AI"
              width="38"
              height="38"
            />
            <div>
              <strong class="web-brand__title">SafeMama.ai</strong>
              <span class="web-brand__sub">{{ headerSubtitle() }}</span>
            </div>
          </div>

          <div class="web-header__right">
            <app-status-badge [tone]="isAsc() ? 'coral' : 'teal'">
              {{ roleLabel() }}
            </app-status-badge>

            <span class="web-user-name">{{ authService.fullName() }}</span>

            <a
              routerLink="/changer-mot-de-passe"
              class="web-header__btn"
              aria-label="Changer mon mot de passe"
              title="Changer mon mot de passe"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="3" y="11" width="18" height="11" rx="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            </a>

            <button
              type="button"
              class="web-header__btn"
              (click)="onLogout()"
              aria-label="Se déconnecter"
              title="Se déconnecter"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <nav class="web-nav" aria-label="Navigation principale">
        <div class="web-nav__inner">
          @for (item of navItems(); track item.route) {
            <a
              class="web-nav__item"
              [routerLink]="item.route"
              routerLinkActive="is-active"
              [routerLinkActiveOptions]="{ exact: item.exact ?? false }"
            >
              <span class="web-nav__icon" aria-hidden="true">
                @switch (item.icon) {
                  @case ('home') {
                    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
                  }
                  @case ('calendar') {
                    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
                  }
                  @case ('chat') {
                    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                  }
                  @case ('book') {
                    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>
                  }
                  @case ('csps') {
                    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M12 10v6"/><path d="M9 13h6"/></svg>
                  }
                  @case ('phone') {
                    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>
                  }
                }
              </span>
              <span>{{ item.label }}</span>
            </a>
          }
        </div>
      </nav>

      <main id="main-content" tabindex="-1" class="web-main">
        <router-outlet />
      </main>

      <app-footer />
    </div>
  `,
  styles: `
    .web-page {
      min-height: 100dvh;
      display: flex;
      flex-direction: column;
      background: var(--sm-bg);
    }

    .web-header {
      background: var(--sm-teal-dark);
      color: #ffffff;
    }

    .web-header__inner {
      max-width: 988px;
      margin: 0 auto;
      padding: 14px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }

    .web-brand {
      display: flex;
      align-items: center;
      gap: 12px;

      img {
        width: 38px;
        height: 38px;
        object-fit: contain;
        flex-shrink: 0;
      }
    }

    .web-brand__title {
      display: block;
      font-family: var(--sm-font-display);
      font-size: 18px;
      font-weight: 800;
      line-height: 1.15;
    }

    .web-brand__sub {
      display: block;
      font-size: 12px;
      color: #CCFBF1;
    }

    .web-header__right {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .web-user-name {
      font-size: 14px;
      font-weight: 600;
      color: #ffffff;
    }

    .web-header__btn {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      border: 1px solid rgba(255, 255, 255, 0.28);
      background: rgba(255, 255, 255, 0.12);
      color: #ffffff;
      display: grid;
      place-items: center;
      cursor: pointer;
      text-decoration: none;
      transition: background-color 0.15s ease;

      &:hover {
        background: rgba(255, 255, 255, 0.22);
      }
    }

    .web-nav {
      background: #ffffff;
      border-bottom: 1px solid var(--sm-border);
    }

    .web-nav__inner {
      max-width: 988px;
      margin: 0 auto;
      padding: 8px 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
    }

    .web-nav__item {
      flex: 0 1 176px;
      min-height: 50px;
      padding: 8px 12px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      text-decoration: none;
      color: var(--sm-muted);
      font-size: 14px;
      font-weight: 600;
      transition: background-color 0.15s ease, color 0.15s ease;

      &:hover {
        background: #F1F5F9;
        color: var(--sm-ink);
      }

      &.is-active {
        background: var(--sm-teal-50);
        color: var(--sm-teal-dark);
        font-weight: 700;
      }
    }

    .web-nav__icon {
      display: grid;
      place-items: center;
      flex-shrink: 0;
    }

    .web-main {
      flex: 1;
      width: 100%;
      max-width: 988px;
      margin: 0 auto;
      padding: 24px 24px 36px;

      &:focus {
        outline: none;
      }
    }

    @media (max-width: 760px) {
      .web-header__inner {
        padding: 12px 16px;
      }

      .web-user-name {
        display: none;
      }

      .web-nav__inner {
        padding: 6px 8px;
        gap: 4px;
        justify-content: space-between;
      }

      .web-nav__item {
        flex: 1 1 0;
        flex-direction: column;
        gap: 4px;
        padding: 6px 4px;
        font-size: 12px;
        text-align: center;
        min-height: 52px;
      }

      .web-main {
        padding: 18px 16px 28px;
      }
    }
  `,
})
export class WebLayoutComponent {
  protected readonly authService = inject(AuthService);

  protected readonly isAsc = computed(() => this.authService.userRole() === 'ASC');
  protected readonly navItems = computed(() => (this.isAsc() ? ASC_NAV : PATIENTE_NAV));

  protected readonly roleLabel = computed(() => {
    const role = this.authService.userRole();
    return role ? ROLE_SHORT_LABELS[role] : '';
  });

  protected readonly headerSubtitle = computed(() => {
    const user = this.authService.currentUser();
    if (this.isAsc()) {
      const village = user?.village ? ` · ${user.village}` : '';
      return `Agent de santé communautaire${village}`;
    }
    return user?.cspsNom ? `Rattachée au ${user.cspsNom}` : 'Accompagnement grossesse & suivi';
  });

  protected onLogout(): void {
    this.authService.logout('/connexion');
  }
}
