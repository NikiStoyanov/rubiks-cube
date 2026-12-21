import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { LanguageService } from '../../../services/language.service';

@Component({
  selector: 'app-shortcuts-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (isOpen()) {
      <div class="shortcuts-card animate-fade-in">
        <div class="shortcuts-header">
          <div class="shortcuts-header-left">
            <div class="shortcuts-header-icon">
              <svg
                class="icon-md"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <rect width="18" height="12" x="3" y="6" rx="2" />
                <path d="M7 10h.01M11 10h.01M15 10h.01M7 14h10" />
              </svg>
            </div>
            <div>
              <h2 class="shortcuts-title">{{ t().shortcutsModalTitle }}</h2>
              <p class="shortcuts-subtitle">{{ t().shortcutsModalDesc }}</p>
            </div>
          </div>
          <button type="button" (click)="close.emit()" class="shortcuts-close-btn">&times;</button>
        </div>

        <div class="shortcuts-grid">
          <!-- Faces -->
          <div class="shortcut-card">
            <span class="shortcut-cat shortcut-cat--cyan">{{ t().shortcutsFaces }}</span>
            <div class="shortcut-keys-wrap">
              @for (faceKey of faceKeys; track faceKey) {
                <kbd class="kbd-key kbd-key--amber">{{ faceKey }}</kbd>
              }
            </div>
          </div>

          <!-- Inverses / Primes -->
          <div class="shortcut-card">
            <span class="shortcut-cat shortcut-cat--emerald">{{ t().shortcutsPrimes }}</span>
            <div class="shortcut-keys-row">
              <kbd class="kbd-key kbd-key--slate">Shift</kbd>
              <span class="shortcut-sep">+</span>
              <kbd class="kbd-key kbd-key--emerald">Key</kbd>
              <span class="shortcut-hint">(R', U', ...)</span>
            </div>
          </div>

          <!-- Slices -->
          <div class="shortcut-card">
            <span class="shortcut-cat shortcut-cat--purple">{{ t().shortcutsSlices }}</span>
            <div class="shortcut-keys-wrap">
              @for (sliceKey of sliceKeys; track sliceKey) {
                <kbd class="kbd-key kbd-key--purple">{{ sliceKey }}</kbd>
              }
            </div>
          </div>

          <!-- Undo & Modals -->
          <div class="shortcut-card">
            <span class="shortcut-cat shortcut-cat--rose">{{ t().shortcutsUndo }}</span>
            <div class="shortcut-keys-row shortcut-keys-row--loose">
              <kbd class="kbd-key kbd-key--rose">Z</kbd>
              <span class="shortcut-sep">/</span>
              <kbd class="kbd-key kbd-key--rose">Ctrl+Z</kbd>
            </div>
          </div>
        </div>

        <div class="shortcuts-footer">
          <button type="button" (click)="close.emit()" class="ok-btn">OK</button>
        </div>
      </div>
    }
  `,
  styles: `
    .shortcuts-card {
      width: 100%;
      background: #0f172a;
      border: 1px solid rgba(51, 65, 85, 0.8);
      border-radius: 1rem;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.6);
      padding: 1.5rem;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }

    .shortcuts-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-bottom: 0.75rem;
      border-bottom: 1px solid #1e293b;
    }

    .shortcuts-header-left {
      display: flex;
      align-items: center;
      gap: 0.625rem;
    }

    .shortcuts-header-icon {
      width: 2rem;
      height: 2rem;
      border-radius: 0.5rem;
      background: rgba(6, 182, 212, 0.1);
      border: 1px solid rgba(6, 182, 212, 0.3);
      display: flex;
      align-items: center;
      justify-content: center;
      color: #22d3ee;
      flex-shrink: 0;
    }

    .shortcuts-title {
      font-size: 1rem;
      font-weight: 700;
      color: #ffffff;
      margin: 0;
    }

    .shortcuts-subtitle {
      font-size: 0.75rem;
      color: #94a3b8;
    }

    .shortcuts-close-btn {
      color: #94a3b8;
      font-size: 1.25rem;
      padding: 0.25rem 0.5rem;
      line-height: 1;
      transition: color 0.15s ease;
    }

    .shortcuts-close-btn:hover {
      color: #ffffff;
    }

    .shortcuts-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 0.75rem;
      font-size: 0.875rem;
    }

    @media (min-width: 640px) {
      .shortcuts-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    .shortcut-card {
      background: rgba(30, 41, 59, 0.6);
      padding: 0.75rem;
      border-radius: 0.75rem;
      border: 1px solid rgba(51, 65, 85, 0.5);
      display: flex;
      flex-direction: column;
      gap: 0.375rem;
    }

    .shortcut-cat {
      font-size: 0.75rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.025em;
    }

    .shortcut-cat--cyan {
      color: #22d3ee;
    }
    .shortcut-cat--emerald {
      color: #34d399;
    }
    .shortcut-cat--purple {
      color: #c084fc;
    }
    .shortcut-cat--rose {
      color: #fb7185;
    }

    .shortcut-keys-wrap {
      display: flex;
      flex-wrap: wrap;
      gap: 0.375rem;
      margin-top: 0.25rem;
    }

    .shortcut-keys-row {
      display: flex;
      align-items: center;
      gap: 0.375rem;
      margin-top: 0.25rem;
    }

    .shortcut-keys-row--loose {
      gap: 0.5rem;
    }

    .kbd-key {
      padding: 0.25rem 0.5rem;
      background: #0f172a;
      border: 1px solid #334155;
      border-radius: 0.25rem;
      font-family: var(--font-mono);
      font-size: 0.75rem;
      font-weight: 700;
    }

    .kbd-key--amber {
      color: #fcd34d;
    }
    .kbd-key--slate {
      color: #cbd5e1;
    }
    .kbd-key--emerald {
      color: #6ee7b7;
    }
    .kbd-key--purple {
      color: #d8b4fe;
    }
    .kbd-key--rose {
      color: #fda4af;
    }

    .shortcut-sep {
      color: #94a3b8;
      font-size: 0.75rem;
    }

    .shortcut-hint {
      font-size: 0.75rem;
      color: #94a3b8;
      margin-left: 0.25rem;
      font-family: var(--font-mono);
    }

    .shortcuts-footer {
      padding-top: 0.5rem;
      display: flex;
      justify-content: flex-end;
      border-top: 1px solid #1e293b;
    }

    .ok-btn {
      padding: 0.5rem 1rem;
      background: #1e293b;
      color: #ffffff;
      border-radius: 0.5rem;
      font-size: 0.75rem;
      font-weight: 600;
      transition: background-color 0.15s ease;
    }

    .ok-btn:hover {
      background: #334155;
    }
  `,
})
export class ShortcutsModalComponent {
  private readonly languageService = inject(LanguageService);
  readonly t = this.languageService.t;

  readonly isOpen = input.required<boolean>();
  readonly close = output<void>();

  readonly faceKeys = ['R', 'L', 'U', 'D', 'F', 'B'] as const;
  readonly sliceKeys = ['M', 'E', 'S'] as const;
}
