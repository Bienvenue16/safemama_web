import { Component, inject } from '@angular/core';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  template: `
    <div
      class="toast-stack"
      role="region"
      aria-label="Notifications système"
      aria-live="polite"
      aria-atomic="false"
    >
      @for (toast of toastService.toasts(); track toast.id) {
        <div
          class="toast"
          [class]="'toast toast--' + toast.type"
          [attr.role]="toast.type === 'error' ? 'alert' : 'status'"
        >
          <div class="toast__content">
            @if (toast.title) {
              <strong class="toast__title">{{ toast.title }}</strong>
            }
            <p class="toast__message">{{ toast.message }}</p>
          </div>
          <button
            type="button"
            class="toast__close"
            (click)="toastService.dismiss(toast.id)"
            aria-label="Fermer la notification"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      }
    </div>
  `,
  styles: `
    .toast-stack {
      position: fixed;
      top: 16px;
      right: 16px;
      z-index: 9500;
      display: flex;
      flex-direction: column;
      gap: 10px;
      width: min(400px, calc(100vw - 32px));
      pointer-events: none;
    }

    .toast {
      pointer-events: auto;
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      padding: 14px 14px 14px 16px;
      border-radius: var(--sm-radius-md);
      background: #ffffff;
      border: 1px solid var(--sm-border);
      border-left-width: 5px;
      box-shadow: var(--sm-shadow-elevated);
      color: var(--sm-ink);
    }

    .toast--success {
      border-left-color: var(--sm-green-text);
    }

    .toast--error {
      border-left-color: var(--sm-red-text);
      background: #FFFDFD;
    }

    .toast--warning {
      border-left-color: var(--sm-amber-text);
      background: #FFFDF7;
    }

    .toast--info {
      border-left-color: var(--sm-teal-dark);
    }

    .toast__content {
      flex: 1;
      min-width: 0;
    }

    .toast__title {
      display: block;
      font-size: 14px;
      font-weight: 700;
      margin-bottom: 2px;
    }

    .toast__message {
      margin: 0;
      font-size: 13px;
      color: var(--sm-ink-soft);
      line-height: 1.45;
    }

    .toast__close {
      flex-shrink: 0;
      width: 44px;
      height: 44px;
      margin: -8px -6px -8px 0;
      border: 0;
      border-radius: 10px;
      background: transparent;
      color: var(--sm-muted);
      display: grid;
      place-items: center;
      cursor: pointer;

      &:hover {
        background: #F1F5F9;
        color: var(--sm-ink);
      }
    }
  `,
})
export class ToastContainerComponent {
  protected readonly toastService = inject(ToastService);
}
