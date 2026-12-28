import { Component, DestroyRef, HostListener, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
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

interface WebBreadcrumbItem {
  label: string;
  route: string | null;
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

const WEB_SEGMENTS: Record<string, string> = {
  suivi: 'Mon suivi grossesse',
  chatbot: 'Assistant SafeMama',
  conseils: 'Conseils validés',
  csps: 'Mon CSPS',
  relances: 'Relances terrain',
};

@Component({
  selector: 'app-web-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, StatusBadgeComponent, FooterComponent],
  template: `
    <a class="skip-link" href="#main-content">Aller au contenu principal</a>

    <div class="web-page">
      <div class="web-sticky-top">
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
              <div class="web-profile-wrap">
                <button
                  type="button"
                  class="web-profile-trigger"
                  (click)="toggleProfileMenu($event)"
                  [attr.aria-expanded]="profileMenuOpen()"
                  aria-haspopup="menu"
                  aria-label="Menu du compte utilisateur"
                >
                  <span class="web-avatar" aria-hidden="true">{{ authService.initials() }}</span>
                  <span class="web-user-info">
                    <strong>{{ authService.fullName() }}</strong>
                    <span>{{ roleLabel() }}</span>
                  </span>
                  <svg
                    class="web-chevron"
                    [class.is-open]="profileMenuOpen()"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </button>

                @if (profileMenuOpen()) {
                  <div class="web-dropdown" role="menu" (click)="$event.stopPropagation()">
                    <div class="web-dropdown__head">
                      <strong>{{ authService.fullName() }}</strong>
                      <span>{{ authService.currentUser()?.numeroTelephone }}</span>
                      <div class="web-dropdown__badge">
                        <app-status-badge [tone]="isAsc() ? 'coral' : 'teal'" [dot]="true">
                          {{ roleLabel() }}
                        </app-status-badge>
                      </div>
                    </div>

                    <a
                      routerLink="/changer-mot-de-passe"
                      class="web-dropdown__item"
                      role="menuitem"
                      (click)="closeProfileMenu()"
                    >
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <rect x="3" y="11" width="18" height="11" rx="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                      </svg>
                      <span>Modifier mon mot de passe</span>
                    </a>

                    <div class="web-dropdown__sep" role="separator"></div>

                    <button
                      type="button"
                      class="web-dropdown__item web-dropdown__item--danger"
                      role="menuitem"
                      (click)="onLogout()"
                    >
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                        <polyline points="16 17 21 12 16 7" />
                        <line x1="21" y1="12" x2="9" y2="12" />
                      </svg>
                      <span>Se déconnecter</span>
                    </button>
                  </div>
                }
              </div>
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
      </div>

      <main id="main-content" tabindex="-1" class="web-main">
        @if (breadcrumbs().length > 1) {
          <nav class="web-breadcrumb" aria-label="Fil d'Ariane">
            <ol>
              @for (crumb of breadcrumbs(); track crumb.label; let isLast = $last) {
                <li>
                  @if (!isLast && crumb.route) {
                    <a [routerLink]="crumb.route">{{ crumb.label }}</a>
                    <span aria-hidden="true">/</span>
                  } @else {
                    <span aria-current="page" class="web-breadcrumb__current">{{ crumb.label }}</span>
                  }
                </li>
              }
            </ol>
          </nav>
        }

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

    .web-sticky-top {
      position: sticky;
      top: 0;
      z-index: 30;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.06);
    }

    .web-header {
      background: var(--sm-teal-dark);
      color: #ffffff;
    }

    .web-header__inner {
      max-width: 988px;
      margin: 0 auto;
      padding: 12px 24px;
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

    .web-profile-wrap {
      position: relative;
    }

    .web-profile-trigger {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      min-height: 44px;
      padding: 4px 12px 4px 5px;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.28);
      background: rgba(255, 255, 255, 0.12);
      color: #ffffff;
      cursor: pointer;
      font-family: inherit;
      text-align: left;

      &:hover {
        background: rgba(255, 255, 255, 0.2);
      }
    }

    .web-avatar {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      background: #ffffff;
      color: var(--sm-teal-dark);
      display: grid;
      place-items: center;
      font-weight: 800;
      font-size: 12px;
      flex-shrink: 0;
    }

    .web-user-info {
      display: flex;
      flex-direction: column;
      line-height: 1.2;

      strong {
        font-size: 13px;
        color: #ffffff;
      }

      span {
        font-size: 11px;
        color: #CCFBF1;
      }
    }

    .web-chevron {
      transition: transform 0.15s ease;

      &.is-open {
        transform: rotate(180deg);
      }
    }

    .web-dropdown {
      position: absolute;
      top: calc(100% + 8px);
      right: 0;
      width: 256px;
      background: #ffffff;
      color: var(--sm-ink);
      border: 1px solid var(--sm-border);
      border-radius: 14px;
      box-shadow: var(--sm-shadow-elevated);
      padding: 8px;
      z-index: 60;
    }

    .web-dropdown__head {
      padding: 10px 12px 12px;
      border-bottom: 1px solid var(--sm-border);
      margin-bottom: 6px;

      strong {
        display: block;
        font-size: 14px;
      }

      span {
        display: block;
        font-size: 12px;
        color: var(--sm-muted);
        margin-top: 2px;
      }
    }

    .web-dropdown__badge {
      margin-top: 8px;
    }

    .web-dropdown__item {
      display: flex;
      align-items: center;
      gap: 10px;
      width: 100%;
      min-height: 44px;
      padding: 0 12px;
      border: 0;
      border-radius: 10px;
      background: transparent;
      color: var(--sm-ink);
      font-family: inherit;
      font-size: 14px;
      font-weight: 600;
      text-decoration: none;
      cursor: pointer;

      &:hover {
        background: #F1F5F9;
      }
    }

    .web-dropdown__item--danger {
      color: var(--sm-red-text);

      &:hover {
        background: var(--sm-red-bg);
      }
    }

    .web-dropdown__sep {
      height: 1px;
      background: var(--sm-border);
      margin: 6px 4px;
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
      min-height: 48px;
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
      padding: 20px 24px 36px;

      &:focus {
        outline: none;
      }
    }

    .web-breadcrumb {
      margin-bottom: 14px;

      ol {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 6px;
        font-size: 13px;
        color: var(--sm-muted);
      }

      li {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }

      a {
        color: var(--sm-teal-dark);
        font-weight: 600;
        text-decoration: none;

        &:hover {
          text-decoration: underline;
        }
      }
    }

    .web-breadcrumb__current {
      color: var(--sm-ink);
      font-weight: 700;
    }

    @media (max-width: 760px) {
      .web-header__inner {
        padding: 10px 14px;
      }

      .web-user-info {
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
        padding: 16px 14px 28px;
      }
    }
  `,
})
export class WebLayoutComponent {
  protected readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly profileMenuOpen = signal(false);
  protected readonly currentUrl = signal(this.router.url);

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

  protected readonly breadcrumbs = computed<WebBreadcrumbItem[]>(() => {
    const cleanUrl = this.currentUrl().split('?')[0].split('#')[0];
    const parts = cleanUrl.split('/').filter(Boolean);
    const rootRoute = this.isAsc() ? '/asc' : '/patiente';
    const rootLabel = this.isAsc() ? 'Espace ASC' : 'Mon espace';

    if (parts.length <= 1) {
      return [];
    }

    const crumbs: WebBreadcrumbItem[] = [{ label: rootLabel, route: rootRoute }];
    let acc = rootRoute;
    for (let i = 1; i < parts.length; i++) {
      const seg = parts[i];
      acc += `/${seg}`;
      const isLast = i === parts.length - 1;
      const mapped = WEB_SEGMENTS[seg] ?? 'Détail';
      crumbs.push({ label: mapped, route: isLast ? null : acc });
    }
    return crumbs;
  });

  constructor() {
    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((e) => {
        this.currentUrl.set(e.urlAfterRedirects);
        this.profileMenuOpen.set(false);
      });
  }

  @HostListener('document:click')
  protected onDocumentClick(): void {
    if (this.profileMenuOpen()) {
      this.profileMenuOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  protected onEscapeKey(): void {
    this.profileMenuOpen.set(false);
  }

  protected toggleProfileMenu(event: Event): void {
    event.stopPropagation();
    this.profileMenuOpen.update((open) => !open);
  }

  protected closeProfileMenu(): void {
    this.profileMenuOpen.set(false);
  }

  protected onLogout(): void {
    this.profileMenuOpen.set(false);
    this.authService.logout('/connexion');
  }
}
