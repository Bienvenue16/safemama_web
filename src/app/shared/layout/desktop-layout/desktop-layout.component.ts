import { Component, DestroyRef, HostListener, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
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

interface BreadcrumbItem {
  label: string;
  route: string | null;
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

const SEGMENT_LABELS: Record<string, string> = {
  comptes: 'Gestion des comptes',
  csps: 'Centres de santé (CSPS)',
  'regles-calendrier': 'Règles du calendrier CPN',
  'journaux-acces': 'Journal des accès',
  moderation: 'Modération des conseils',
  communications: 'Communications & Rappels',
  patientes: 'Dossiers patientes',
  'rendez-vous': 'Rendez-vous & Vaccinations',
  'assistant-editorial': 'Assistant éditorial',
  conseils: 'Gestion des conseils',
};

@Component({
  selector: 'app-desktop-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, StatusBadgeComponent, FooterComponent],
  template: `
    <a class="skip-link" href="#main-content">Aller au contenu principal</a>

    <div class="desk-viewport">
      <div class="sm-signature-bar" aria-hidden="true"></div>

      <div class="desk-shell" [class.desk-shell--rail]="sidebarCollapsed()">
        @if (mobileMenuOpen()) {
          <div class="dk-backdrop" (click)="closeMobileMenu()" aria-hidden="true"></div>
        }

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
            <div class="dk-top__left">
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

              <nav class="dk-breadcrumb" aria-label="Fil d'Ariane">
                <ol>
                  @for (crumb of breadcrumbs(); track crumb.label; let isLast = $last) {
                    <li>
                      @if (!isLast && crumb.route) {
                        <a [routerLink]="crumb.route">{{ crumb.label }}</a>
                        <span class="dk-breadcrumb__sep" aria-hidden="true">/</span>
                      } @else {
                        <span aria-current="page" class="dk-breadcrumb__current">{{ crumb.label }}</span>
                      }
                    </li>
                  }
                </ol>
              </nav>
            </div>

            <div class="dk-top__right">
              @if (authService.currentUser()?.cspsNom; as cspsNom) {
                <span class="dk-csps-pill">{{ cspsNom }}</span>
              }

              <div class="dk-profile-wrap">
                <button
                  type="button"
                  class="dk-profile-trigger"
                  (click)="toggleProfileMenu($event)"
                  [attr.aria-expanded]="profileMenuOpen()"
                  aria-haspopup="menu"
                  aria-label="Menu du compte utilisateur"
                >
                  <span class="dk-avatar" aria-hidden="true">{{ authService.initials() }}</span>
                  <span class="dk-user__info">
                    <strong>{{ authService.fullName() }}</strong>
                    <span class="dk-user__role">{{ roleLabel() }}</span>
                  </span>
                  <svg
                    class="dk-chevron"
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
                  <div class="dk-dropdown" role="menu" (click)="$event.stopPropagation()">
                    <div class="dk-dropdown__head">
                      <strong>{{ authService.fullName() }}</strong>
                      <span>{{ authService.currentUser()?.numeroTelephone }}</span>
                      <div class="dk-dropdown__badges">
                        <app-status-badge [tone]="roleBadgeTone()" [dot]="true">
                          {{ roleLabel() }}
                        </app-status-badge>
                      </div>
                    </div>

                    <a
                      routerLink="/changer-mot-de-passe"
                      class="dk-dropdown__item"
                      role="menuitem"
                      (click)="closeProfileMenu()"
                    >
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <rect x="3" y="11" width="18" height="11" rx="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                      </svg>
                      <span>Modifier mon mot de passe</span>
                    </a>

                    <div class="dk-dropdown__sep" role="separator"></div>

                    <button
                      type="button"
                      class="dk-dropdown__item dk-dropdown__item--danger"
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
          </header>

          <div class="dk-scroll">
            <main id="main-content" tabindex="-1" class="dk-body">
              <router-outlet />
            </main>
            <app-footer />
          </div>
        </div>
      </div>
    </div>
  `,
  styles: `
    /* App-shell verrouillé sur la hauteur de l'écran : sidebar et header fixes */
    .desk-viewport {
      height: 100dvh;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      background: var(--sm-emerald-bg);
    }

    .desk-shell {
      flex: 1;
      display: flex;
      min-height: 0;
      overflow: hidden;
      position: relative;
    }

    .dk-backdrop {
      display: none;
    }

    .dk-side {
      width: var(--sm-sidebar-width);
      flex: none;
      height: 100%;
      background: linear-gradient(180deg, var(--sm-emerald) 0%, var(--sm-emerald-dark) 100%);
      color: #E6F4EE;
      display: flex;
      flex-direction: column;
      padding: 18px 14px 14px;
      overflow-y: auto;
      transition: width 0.2s ease;
      z-index: 30;
    }

    .dk-brand {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 6px;
      padding: 4px 0 16px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.14);
      margin-bottom: 12px;
      flex-shrink: 0;
    }

    .dk-brand__full {
      width: 100%;
      max-width: 170px;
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
      flex: 1;
      overflow-y: auto;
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
      flex-shrink: 0;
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
      flex-shrink: 0;
      margin-top: 12px;
      padding-top: 12px;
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
      height: 100%;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    /* Header fixe en haut de la zone principale */
    .dk-top {
      flex: none;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      min-height: 66px;
      padding: 8px 28px;
      background: #ffffff;
      border-bottom: 1px solid #E2EBE7;
      box-shadow: 0 1px 4px rgba(15, 23, 42, 0.04);
      z-index: 25;
    }

    .dk-top__left {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 0;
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
      flex-shrink: 0;
    }

    .dk-breadcrumb ol {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      font-size: 14px;
    }

    .dk-breadcrumb li {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .dk-breadcrumb a {
      color: var(--sm-muted);
      font-weight: 600;
      text-decoration: none;
      padding: 4px 6px;
      border-radius: 6px;

      &:hover {
        color: var(--sm-emerald);
        background: var(--sm-emerald-soft);
      }
    }

    .dk-breadcrumb__sep {
      color: #94A3B8;
      font-size: 13px;
    }

    .dk-breadcrumb__current {
      color: var(--sm-ink);
      font-weight: 700;
    }

    .dk-top__right {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-shrink: 0;
    }

    .dk-csps-pill {
      padding: 6px 12px;
      border-radius: 999px;
      background: var(--sm-emerald-soft);
      color: var(--sm-emerald);
      font-size: 13px;
      font-weight: 700;
    }

    /* Menu profil utilisateur déroulant */
    .dk-profile-wrap {
      position: relative;
    }

    .dk-profile-trigger {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      min-height: 46px;
      padding: 4px 10px 4px 6px;
      border-radius: 999px;
      border: 1px solid var(--sm-border);
      background: #F8FBFA;
      cursor: pointer;
      font-family: inherit;
      text-align: left;
      transition: background-color 0.15s ease, border-color 0.15s ease;

      &:hover {
        background: var(--sm-emerald-soft);
        border-color: #B7E4CE;
      }
    }

    .dk-avatar {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      background: linear-gradient(135deg, var(--sm-emerald), var(--sm-green));
      color: #ffffff;
      display: grid;
      place-items: center;
      font-weight: 800;
      font-size: 13px;
      flex-shrink: 0;
    }

    .dk-user__info {
      display: flex;
      flex-direction: column;
      line-height: 1.2;

      strong {
        font-size: 13px;
        color: var(--sm-ink);
      }
    }

    .dk-user__role {
      font-size: 11px;
      font-weight: 600;
      color: var(--sm-muted);
    }

    .dk-chevron {
      color: var(--sm-muted);
      transition: transform 0.15s ease;

      &.is-open {
        transform: rotate(180deg);
      }
    }

    .dk-dropdown {
      position: absolute;
      top: calc(100% + 8px);
      right: 0;
      width: 260px;
      background: #ffffff;
      border: 1px solid var(--sm-border);
      border-radius: 14px;
      box-shadow: var(--sm-shadow-elevated);
      padding: 8px;
      z-index: 60;
    }

    .dk-dropdown__head {
      padding: 10px 12px 12px;
      border-bottom: 1px solid var(--sm-border);
      margin-bottom: 6px;

      strong {
        display: block;
        font-size: 14px;
        color: var(--sm-ink);
      }

      span {
        display: block;
        font-size: 12px;
        color: var(--sm-muted);
        margin-top: 2px;
      }
    }

    .dk-dropdown__badges {
      margin-top: 8px;
    }

    .dk-dropdown__item {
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
      text-align: left;

      &:hover {
        background: #F1F5F9;
      }
    }

    .dk-dropdown__item--danger {
      color: var(--sm-red-text);

      &:hover {
        background: var(--sm-red-bg);
      }
    }

    .dk-dropdown__sep {
      height: 1px;
      background: var(--sm-border);
      margin: 6px 4px;
    }

    /* Seule cette zone défile verticalement */
    .dk-scroll {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
    }

    .dk-body {
      flex: 1 0 auto;
      padding: 24px 28px 36px;
      max-width: 1320px;
      width: 100%;

      &:focus {
        outline: none;
      }
    }

    @media (max-width: 900px) {
      .dk-mobile-btn {
        display: grid;
      }

      .dk-backdrop {
        display: block;
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        z-index: 35;
      }

      .dk-side {
        position: fixed;
        top: 0;
        bottom: 0;
        left: 0;
        width: 268px;
        transform: translateX(-100%);
        transition: transform 0.2s ease;
        z-index: 40;
      }

      .dk-side--mobile-open {
        transform: translateX(0);
      }

      .dk-foot__toggle {
        display: none;
      }

      .dk-top {
        padding: 8px 14px;
      }

      .dk-csps-pill,
      .dk-user__info {
        display: none;
      }

      .dk-profile-trigger {
        padding: 4px 8px 4px 4px;
      }

      .dk-body {
        padding: 18px 14px 28px;
      }
    }
  `,
})
export class DesktopLayoutComponent {
  protected readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly sidebarCollapsed = signal(false);
  protected readonly mobileMenuOpen = signal(false);
  protected readonly profileMenuOpen = signal(false);
  protected readonly currentUrl = signal(this.router.url);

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

  protected readonly breadcrumbs = computed<BreadcrumbItem[]>(() => {
    const cleanUrl = this.currentUrl().split('?')[0].split('#')[0];
    const parts = cleanUrl.split('/').filter(Boolean);
    const isAdmin = this.authService.userRole() === 'ADMIN';
    const rootRoute = isAdmin ? '/admin' : '/agent';
    const rootLabel = isAdmin ? 'Administration' : 'Agent de santé';

    if (parts.length <= 1) {
      return [
        { label: rootLabel, route: rootRoute },
        { label: isAdmin ? 'Statistiques générales' : 'Tableau de bord', route: null },
      ];
    }

    const crumbs: BreadcrumbItem[] = [{ label: rootLabel, route: rootRoute }];
    let acc = rootRoute;
    for (let i = 1; i < parts.length; i++) {
      const seg = parts[i];
      acc += `/${seg}`;
      const isLast = i === parts.length - 1;
      const mapped = SEGMENT_LABELS[seg] ?? (seg.match(/^\d+$/) ? `Dossier #${seg}` : seg);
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
        this.mobileMenuOpen.set(false);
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
    this.mobileMenuOpen.set(false);
  }

  protected toggleSidebar(): void {
    this.sidebarCollapsed.update((collapsed) => !collapsed);
  }

  protected toggleMobileMenu(): void {
    this.mobileMenuOpen.update((open) => !open);
  }

  protected closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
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
    this.authService.logout('/connexion-centre');
  }
}
