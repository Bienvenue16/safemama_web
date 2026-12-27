import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ROLE_SHORT_LABELS } from '../../../core/models/auth.models';
import { AuthService } from '../../../core/services/auth.service';
import { StatusBadgeComponent } from '../../components/status-badge/status-badge.component';
import { FooterComponent } from '../footer/footer.component';

interface DesktopNavItem {
  label: string;
  route: string;
  exact?: boolean;
  icon:
    | 'dashboard'
    | 'users'
    | 'csps'
    | 'calendar'
    | 'audit'
    | 'moderation'
    | 'messages'
    | 'patients'
    | 'sparkles'
    | 'book';
}

const ADMIN_NAV_ITEMS: DesktopNavItem[] = [
  { label: 'Statistiques', route: '/admin', exact: true, icon: 'dashboard' },
  { label: 'Comptes', route: '/admin/comptes', icon: 'users' },
  { label: 'Centres CSPS', route: '/admin/csps', icon: 'csps' },
  { label: 'Calendrier CPN', route: '/admin/regles-calendrier', icon: 'calendar' },
  { label: 'Journal d’accès', route: '/admin/journaux-acces', icon: 'audit' },
  { label: 'Modération', route: '/admin/moderation', icon: 'moderation' },
  { label: 'Communications', route: '/admin/communications', icon: 'messages' },
];

const AGENT_NAV_ITEMS: DesktopNavItem[] = [
  { label: 'Tableau de bord', route: '/agent', exact: true, icon: 'dashboard' },
  { label: 'Dossiers patientes', route: '/agent/patientes', icon: 'patients' },
  { label: 'Rendez-vous', route: '/agent/rendez-vous', icon: 'calendar' },
  { label: 'Assistant éditorial', route: '/agent/assistant-editorial', icon: 'sparkles' },
  { label: 'Gestion conseils', route: '/agent/conseils', icon: 'book' },
  { label: 'Communications', route: '/agent/communications', icon: 'messages' },
];

@Component({
  selector: 'app-desktop-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, StatusBadgeComponent, FooterComponent],
  template: `
    <a class="skip-link" href="#main-content">Aller au contenu principal</a>

    <div class="desk-page">
      <div class="sm-signature-bar" aria-hidden="true"></div>

      <div class="desk-shell" [class.desk-shell--rail]="sidebarCollapsed()">
        <aside
          class="dk-side"
          [class.dk-side--mobile-open]="mobileMenuOpen()"
          aria-label="Navigation principale"
        >
          <div class="dk-brand">
            @if (sidebarCollapsed()) {
              <img
                class="dk-brand__compact"
                src="assets/logo/logo_safemama_blanc.png"
                alt="SafeMama.AI"
                width="42"
                height="42"
              />
            } @else {
              <img
                class="dk-brand__full"
                src="assets/logo/logo_complet_fond_sombre.png"
                alt="SafeMama.AI"
              />
              <span class="dk-brand__space">{{ spaceTitle() }}</span>
            }
          </div>

          <nav class="dk-nav" aria-label="Sections de l'espace">
            @for (item of navItems(); track item.route) {
              <a
                class="dk-nav__link"
                [routerLink]="item.route"
                routerLinkActive="is-active"
                [routerLinkActiveOptions]="{ exact: item.exact ?? false }"
                [attr.title]="sidebarCollapsed() ? item.label : null"
                (click)="closeMobileMenu()"
              >
                <span class="dk-nav__icon" aria-hidden="true">
                  @switch (item.icon) {
                    @case ('dashboard') {
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>
                    }
                    @case ('users') {
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                    }
                    @case ('csps') {
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M12 10v6"/><path d="M9 13h6"/></svg>
                    }
                    @case ('calendar') {
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
                    }
                    @case ('audit') {
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
                    }
                    @case ('moderation') {
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="m9 15 2 2 4-4"/></svg>
                    }
                    @case ('messages') {
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                    }
                    @case ('patients') {
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                    }
                    @case ('sparkles') {
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/></svg>
                    }
                    @case ('book') {
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>
                    }
                  }
                </span>
                <span class="dk-nav__label">{{ item.label }}</span>
              </a>
            }
          </nav>

          <div class="dk-foot">
            <button
              type="button"
              class="dk-foot__btn dk-foot__toggle"
              (click)="toggleSidebar()"
              [attr.aria-expanded]="!sidebarCollapsed()"
              [attr.aria-label]="sidebarCollapsed() ? 'Déplier le menu' : 'Réduire le menu'"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                @if (sidebarCollapsed()) {
                  <path d="m9 18 6-6-6-6" />
                } @else {
                  <path d="m15 18-6-6 6-6" />
                }
              </svg>
              <span class="dk-nav__label">Réduire le menu</span>
            </button>

            <button
              type="button"
              class="dk-foot__btn dk-foot__logout"
              (click)="onLogout()"
              [attr.title]="sidebarCollapsed() ? 'Se déconnecter' : null"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              <span class="dk-nav__label">Se déconnecter</span>
            </button>
          </div>
        </aside>

        <div class="dk-main">
          <header class="dk-top">
            <button
              type="button"
              class="dk-mobile-btn"
              (click)="toggleMobileMenu()"
              [attr.aria-expanded]="mobileMenuOpen()"
              aria-label="Ouvrir ou fermer le menu de navigation"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>

            <div class="dk-top__context">
              @if (authService.currentUser()?.cspsNom; as cspsNom) {
                <span class="dk-csps-pill">{{ cspsNom }}</span>
              }
              <app-status-badge [tone]="roleBadgeTone()" [dot]="true">
                {{ roleLabel() }}
              </app-status-badge>
            </div>

            <div class="dk-top__actions">
              <a
                routerLink="/changer-mot-de-passe"
                class="dk-top__pwd-link"
                title="Changer mon mot de passe"
              >
                Mot de passe
              </a>

              <div class="dk-vsep" aria-hidden="true"></div>

              <div class="dk-user">
                <div class="dk-avatar" aria-hidden="true">{{ authService.initials() }}</div>
                <div class="dk-user__info">
                  <strong>{{ authService.fullName() }}</strong>
                  <span>{{ authService.currentUser()?.numeroTelephone }}</span>
                </div>
              </div>
            </div>
          </header>

          <main id="main-content" tabindex="-1" class="dk-body">
            <router-outlet />
          </main>
        </div>
      </div>

      <app-footer />
    </div>
  `,
  styles: `
    .desk-page {
      min-height: 100dvh;
      display: flex;
      flex-direction: column;
      background: var(--sm-emerald-bg);
    }

    .desk-shell {
      flex: 1;
      display: flex;
      min-height: 0;
    }

    .dk-side {
      width: var(--sm-sidebar-width);
      flex: none;
      background: linear-gradient(180deg, var(--sm-emerald) 0%, var(--sm-emerald-dark) 100%);
      color: #E6F4EE;
      display: flex;
      flex-direction: column;
      padding: 20px 14px 16px;
      transition: width 0.2s ease;
    }

    .dk-brand {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 6px;
      padding: 4px 0 18px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.14);
      margin-bottom: 14px;
    }

    .dk-brand__full {
      width: 100%;
      max-width: 176px;
      height: auto;
      border-radius: 10px;
    }

    .dk-brand__compact {
      width: 42px;
      height: 42px;
      object-fit: contain;
    }

    .dk-brand__space {
      font-size: 12px;
      font-weight: 600;
      color: var(--sm-emerald-muted);
    }

    .dk-nav {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .dk-nav__link {
      display: flex;
      align-items: center;
      gap: 12px;
      min-height: 44px;
      padding: 10px 12px;
      border-radius: 12px;
      color: #D5EDE3;
      font-size: 14px;
      font-weight: 600;
      text-decoration: none;
      transition: background-color 0.15s ease, color 0.15s ease;

      &:hover {
        background: rgba(255, 255, 255, 0.1);
        color: #ffffff;
      }

      &.is-active {
        background: var(--sm-emerald-pill);
        color: var(--sm-emerald);
        font-weight: 700;
      }
    }

    .dk-nav__icon {
      display: grid;
      place-items: center;
      flex-shrink: 0;
    }

    .dk-nav__label {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .dk-foot {
      margin-top: auto;
      padding-top: 14px;
      border-top: 1px solid rgba(255, 255, 255, 0.14);
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .dk-foot__btn {
      display: flex;
      align-items: center;
      gap: 10px;
      width: 100%;
      min-height: 44px;
      padding: 10px 12px;
      border-radius: 12px;
      border: 1px solid transparent;
      background: transparent;
      color: #D5EDE3;
      font-family: inherit;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      text-align: left;

      &:hover {
        background: rgba(255, 255, 255, 0.1);
      }
    }

    .dk-foot__logout {
      border-color: rgba(254, 202, 202, 0.35);
      color: #FECACA;

      &:hover {
        background: rgba(220, 38, 38, 0.25);
        color: #ffffff;
      }
    }

    /* Mode rail replié (écrans desktop >= 901px) */
    @media (min-width: 901px) {
      .desk-shell--rail .dk-side {
        width: var(--sm-sidebar-rail);
        padding-inline: 10px;
      }

      .desk-shell--rail .dk-nav__link,
      .desk-shell--rail .dk-foot__btn {
        justify-content: center;
        padding-inline: 0;
      }

      .desk-shell--rail .dk-nav__label {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip: rect(0 0 0 0);
      }
    }

    .dk-main {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }

    .dk-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      min-height: 68px;
      padding: 10px 28px;
      background: #ffffff;
      border-bottom: 1px solid #E5ECE9;
    }

    .dk-mobile-btn {
      display: none;
      width: 44px;
      height: 44px;
      border: 1px solid var(--sm-border);
      border-radius: 12px;
      background: var(--sm-emerald-bg);
      color: var(--sm-emerald);
      place-items: center;
      cursor: pointer;
    }

    .dk-top__context {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .dk-csps-pill {
      padding: 5px 12px;
      border-radius: 999px;
      background: var(--sm-emerald-soft);
      color: var(--sm-emerald);
      font-size: 13px;
      font-weight: 700;
    }

    .dk-top__actions {
      display: flex;
      align-items: center;
      gap: 14px;
      margin-left: auto;
    }

    .dk-top__pwd-link {
      display: inline-flex;
      align-items: center;
      min-height: 44px;
      padding: 0 10px;
      border-radius: 10px;
      font-size: 13px;
      font-weight: 600;
      color: var(--sm-teal-dark);
      text-decoration: none;

      &:hover {
        background: var(--sm-teal-50);
      }
    }

    .dk-vsep {
      width: 1px;
      height: 32px;
      background: #E5ECE9;
    }

    .dk-user {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .dk-avatar {
      width: 42px;
      height: 42px;
      border-radius: 50%;
      background: linear-gradient(135deg, var(--sm-emerald), var(--sm-green));
      color: #ffffff;
      display: grid;
      place-items: center;
      font-weight: 800;
      font-size: 14px;
      flex-shrink: 0;
    }

    .dk-user__info {
      display: flex;
      flex-direction: column;

      strong {
        font-size: 14px;
        color: var(--sm-ink);
        line-height: 1.25;
      }

      span {
        font-size: 12px;
        color: var(--sm-muted);
      }
    }

    .dk-body {
      flex: 1;
      padding: 24px 28px 32px;
      max-width: 1320px;
      width: 100%;

      &:focus {
        outline: none;
      }
    }

    @media (max-width: 900px) {
      .desk-shell {
        flex-direction: column;
      }

      .dk-mobile-btn {
        display: grid;
      }

      .dk-side {
        display: none;
        width: 100%;
        padding: 14px;
      }

      .dk-side--mobile-open {
        display: flex;
      }

      .dk-brand,
      .dk-foot__toggle {
        display: none;
      }

      .dk-top {
        padding: 10px 14px;
      }

      .dk-user__info,
      .dk-vsep {
        display: none;
      }

      .dk-body {
        padding: 18px 14px 24px;
      }
    }
  `,
})
export class DesktopLayoutComponent {
  protected readonly authService = inject(AuthService);
  protected readonly sidebarCollapsed = signal(false);
  protected readonly mobileMenuOpen = signal(false);

  protected readonly navItems = computed<DesktopNavItem[]>(() =>
    this.authService.userRole() === 'ADMIN' ? ADMIN_NAV_ITEMS : AGENT_NAV_ITEMS
  );

  protected readonly spaceTitle = computed(() =>
    this.authService.userRole() === 'ADMIN'
      ? 'Administration plateforme'
      : 'Espace Agent de santé'
  );

  protected readonly roleLabel = computed(() => {
    const role = this.authService.userRole();
    return role ? ROLE_SHORT_LABELS[role] : '';
  });

  protected readonly roleBadgeTone = computed(() =>
    this.authService.userRole() === 'ADMIN' ? 'red' : 'emerald'
  );

  protected toggleSidebar(): void {
    this.sidebarCollapsed.update((collapsed) => !collapsed);
  }

  protected toggleMobileMenu(): void {
    this.mobileMenuOpen.update((open) => !open);
  }

  protected closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  protected onLogout(): void {
    this.authService.logout('/connexion-centre');
  }
}
