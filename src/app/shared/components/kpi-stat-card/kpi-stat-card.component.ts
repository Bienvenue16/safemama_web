import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

export type KpiTone = 'emerald' | 'teal' | 'amber' | 'blue' | 'red';

@Component({
  selector: 'app-kpi-stat-card',
  standalone: true,
  imports: [RouterLink],
  template: `
    <article class="kpi-card" [class.kpi-card--alert]="tone() === 'red'">
      <div class="kpi-row">
        <div class="kpi-icon" [class]="'kpi-icon kpi-icon--' + tone()" aria-hidden="true">
          <ng-content select="[kpiIcon]" />
        </div>
        <div class="kpi-body">
          <strong class="kpi-value">{{ value() }}</strong>
          <span class="kpi-label">{{ label() }}</span>
        </div>
      </div>

      @if (delta()) {
        <p class="kpi-delta" [class]="'kpi-delta kpi-delta--' + tone()">
          {{ delta() }}
        </p>
      }

      @if (link()) {
        <a
          class="kpi-go"
          [routerLink]="link()"
          [attr.aria-label]="'Ouvrir ' + label()"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M5 12h14M13 5l7 7-7 7" />
          </svg>
        </a>
      }
    </article>
  `,
  styles: `
    .kpi-card {
      position: relative;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      min-height: 118px;
      padding: 18px 20px 16px;
      border-radius: var(--sm-radius-lg);
      background: var(--sm-surface);
      border: 1px solid var(--sm-border);
      box-shadow: var(--sm-shadow-card);
    }

    .kpi-card--alert {
      background: #FFFDFD;
      border-color: #FECACA;
    }

    .kpi-row {
      display: flex;
      align-items: center;
      gap: 14px;
    }

    .kpi-icon {
      width: 52px;
      height: 52px;
      border-radius: 14px;
      display: grid;
      place-items: center;
      flex-shrink: 0;
    }

    .kpi-icon--emerald {
      background: #E8F7EF;
      color: #15803D;
    }

    .kpi-icon--teal {
      background: #CCFBF1;
      color: #0F766E;
    }

    .kpi-icon--amber {
      background: #FEF3C7;
      color: #B45309;
    }

    .kpi-icon--blue {
      background: #E0F2FE;
      color: #0369A1;
    }

    .kpi-icon--red {
      background: #FEE2E2;
      color: #B91C1C;
    }

    .kpi-body {
      min-width: 0;
    }

    .kpi-value {
      display: block;
      font-family: var(--sm-font-display);
      font-size: clamp(24px, 2.2vw, 30px);
      font-weight: 800;
      color: var(--sm-ink);
      line-height: 1.05;
    }

    .kpi-label {
      display: block;
      margin-top: 4px;
      font-size: 13px;
      font-weight: 500;
      color: var(--sm-muted);
    }

    .kpi-delta {
      margin: 10px 36px 0 0;
      font-size: 12px;
      font-weight: 600;
      color: var(--sm-muted);
    }

    .kpi-delta--emerald,
    .kpi-delta--teal {
      color: var(--sm-green-text);
    }

    .kpi-delta--amber {
      color: var(--sm-amber-text);
    }

    .kpi-delta--red {
      color: var(--sm-red-text);
    }

    .kpi-go {
      position: absolute;
      right: 12px;
      bottom: 12px;
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: var(--sm-emerald-soft);
      color: var(--sm-emerald);
      display: grid;
      place-items: center;
      text-decoration: none;
      transition: background-color 0.15s ease;

      &:hover {
        background: var(--sm-emerald-pill);
      }
    }
  `,
})
export class KpiStatCardComponent {
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  readonly delta = input<string | null>(null);
  readonly tone = input<KpiTone>('emerald');
  readonly link = input<string | null>(null);
}
