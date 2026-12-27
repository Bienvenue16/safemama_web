import { Component, input } from '@angular/core';

export type BadgeTone =
  | 'teal'
  | 'emerald'
  | 'coral'
  | 'red'
  | 'amber'
  | 'green'
  | 'blue'
  | 'neutral';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `
    <span class="sm-badge" [class]="'sm-badge sm-badge--' + tone()">
      @if (dot()) {
        <span class="sm-badge__dot" aria-hidden="true"></span>
      }
      <ng-content />
    </span>
  `,
  styles: `
    .sm-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 600;
      line-height: 1.25;
      white-space: nowrap;
    }

    .sm-badge__dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: currentColor;
      flex-shrink: 0;
    }

    .sm-badge--teal {
      background: #CCFBF1;
      color: #0F766E;
    }

    .sm-badge--emerald {
      background: #D9F2E6;
      color: #0B5C44;
    }

    .sm-badge--green {
      background: #DCFCE7;
      color: #15803D;
    }

    .sm-badge--coral {
      background: #FFEDD5;
      color: #9A3412;
    }

    .sm-badge--amber {
      background: #FEF3C7;
      color: #B45309;
    }

    .sm-badge--red {
      background: #FEE2E2;
      color: #B91C1C;
    }

    .sm-badge--blue {
      background: #E0F2FE;
      color: #0369A1;
    }

    .sm-badge--neutral {
      background: #F1F5F9;
      color: #334155;
    }
  `,
})
export class StatusBadgeComponent {
  readonly tone = input<BadgeTone>('neutral');
  readonly dot = input<boolean>(false);
}
