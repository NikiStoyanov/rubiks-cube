import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { CubeStateService } from '../../../services/cube-state.service';
import { LanguageService } from '../../../services/language.service';
import { ShareService } from '../../../services/share.service';
import { ToastService } from '../../../services/toast.service';
import { RubikGroupAlgebra } from '../../../math/group-algebra';

@Component({
  selector: 'app-share-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (isOpen()) {
      <div class="share-card animate-fade-in">
        <!-- Header -->
        <div class="share-header">
          <div class="share-header-left">
            <div class="share-header-icon">
              <svg
                class="icon-md"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <circle cx="18" cy="5" r="3" />
                <circle cx="6" cy="12" r="3" />
                <circle cx="18" cy="19" r="3" />
                <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
              </svg>
            </div>
            <div>
              <h2 class="share-title">{{ t().shareModalTitle }}</h2>
              <p class="share-subtitle">{{ t().shareModalDesc }}</p>
            </div>
          </div>
          <button type="button" (click)="close.emit()" class="share-close-btn">&times;</button>
        </div>

        <!-- State Status Pill -->
        <div class="status-pill-row">
          <div class="status-left">
            @if (isSolved()) {
              <span class="status-dot status-dot--solved animate-pulse"></span>
              <span class="status-text status-text--solved">{{ t().shareStatusSolved }}</span>
            } @else if (isSolvable()) {
              <span class="status-dot status-dot--solvable"></span>
              <span class="status-text status-text--solvable">{{ t().shareStatusSolvable }}</span>
            } @else {
              <span class="status-dot status-dot--invalid"></span>
              <span class="status-text status-text--invalid">{{ t().shareStatusInvalid }}</span>
            }
          </div>
          <span class="status-last-move">{{ lastMove() }}</span>
        </div>

        <!-- Section 1: Direct URL Link -->
        <div class="share-field">
          <label for="share-url-input" class="share-field-label">
            <span>{{ t().shareDirectLink }}</span>
            @if (isLinkCopied()) {
              <span class="copied-badge animate-fade-in">✓ {{ t().shareLinkCopied }}</span>
            }
          </label>
          <div class="share-input-row">
            <input
              id="share-url-input"
              type="text"
              readonly
              [value]="shareUrl()"
              (click)="selectInput($event)"
              class="share-input share-input--cyan"
            />
            <button type="button" (click)="copyShareLink()" class="copy-primary-btn">
              @if (isLinkCopied()) {
                <svg
                  class="icon-sm"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>✓</span>
              } @else {
                <svg
                  class="icon-sm"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                  <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                </svg>
                <span>{{ t().shareCopyLink }}</span>
              }
            </button>
          </div>
        </div>

        <!-- Section 2: Scramble / Move notation (if moves were made) -->
        @if (shareMoves()) {
          <div class="share-field">
            <label for="share-moves-input" class="share-field-label">
              <span>{{ t().shareScrambleTitle }}</span>
              @if (isMovesCopied()) {
                <span class="copied-badge animate-fade-in">✓ {{ t().shareLinkCopied }}</span>
              }
            </label>
            <div class="share-input-row">
              <input
                id="share-moves-input"
                type="text"
                readonly
                [value]="shareMoves()"
                (click)="selectInput($event)"
                class="share-input share-input--amber"
              />
              <button type="button" (click)="copyMoves()" class="copy-secondary-btn">
                {{ t().shareCopyScramble }}
              </button>
            </div>
          </div>
        }

        <!-- Section 3: 54-facelet code (Facelets) -->
        <div class="share-field">
          <label for="share-facelets-input" class="share-field-label">
            <span>{{ t().shareFaceletsTitle }}</span>
            @if (isFaceletsCopied()) {
              <span class="copied-badge animate-fade-in">✓ {{ t().shareLinkCopied }}</span>
            }
          </label>
          <div class="share-input-row">
            <input
              id="share-facelets-input"
              type="text"
              readonly
              [value]="shareFaceletStr()"
              (click)="selectInput($event)"
              class="share-input share-input--muted"
            />
            <button type="button" (click)="copyFacelets()" class="copy-secondary-btn">
              {{ t().shareCopyFacelets }}
            </button>
          </div>
        </div>

        <!-- Section 4: Social and Native Apps Share -->
        <div class="share-footer">
          <div class="social-links-row">
            <a
              [href]="whatsAppShareUrl()"
              target="_blank"
              rel="noopener noreferrer"
              class="social-pill social-pill--whatsapp"
            >
              <span>💬</span>
              <span>{{ t().shareViaWhatsApp }}</span>
            </a>

            <a
              [href]="telegramShareUrl()"
              target="_blank"
              rel="noopener noreferrer"
              class="social-pill social-pill--telegram"
            >
              <span>✈️</span>
              <span>{{ t().shareViaTelegram }}</span>
            </a>

            <a
              [href]="xShareUrl()"
              target="_blank"
              rel="noopener noreferrer"
              class="social-pill social-pill--x"
            >
              <span>𝕏</span>
              <span>{{ t().shareViaX }}</span>
            </a>
          </div>

          @if (canNativeShare()) {
            <button type="button" (click)="shareViaNative()" class="native-share-btn">
              <svg
                class="icon-sm"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                <polyline points="16 6 12 2 8 6" />
                <line x1="12" y1="2" x2="12" y2="15" />
              </svg>
              <span>{{ t().shareNativeBtn }}</span>
            </button>
          }
        </div>
      </div>
    }
  `,
  styles: `
    .share-card {
      width: 100%;
      background: #0f172a;
      border: 1px solid rgba(51, 65, 85, 0.8);
      border-radius: 1rem;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.6);
      padding: 1.5rem;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    .share-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-bottom: 0.75rem;
      border-bottom: 1px solid #1e293b;
    }

    .share-header-left {
      display: flex;
      align-items: center;
      gap: 0.625rem;
    }

    .share-header-icon {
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

    .share-title {
      font-size: 1rem;
      font-weight: 700;
      color: #ffffff;
      margin: 0;
    }

    .share-subtitle {
      font-size: 0.75rem;
      color: #94a3b8;
    }

    .share-close-btn {
      color: #94a3b8;
      font-size: 1.25rem;
      padding: 0.25rem 0.5rem;
      line-height: 1;
      transition: color 0.15s ease;
    }

    .share-close-btn:hover {
      color: #ffffff;
    }

    .status-pill-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.75rem;
      border-radius: 0.75rem;
      background: rgba(30, 41, 59, 0.6);
      border: 1px solid rgba(51, 65, 85, 0.5);
    }

    .status-left {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .status-dot {
      width: 0.625rem;
      height: 0.625rem;
      border-radius: 9999px;
    }

    .status-dot--solved {
      background: #34d399;
    }
    .status-dot--solvable {
      background: #22d3ee;
    }
    .status-dot--invalid {
      background: #fbbf24;
    }

    .status-text {
      font-size: 0.75rem;
      font-weight: 600;
    }

    .status-text--solved {
      color: #34d399;
    }
    .status-text--solvable {
      color: #67e8f9;
    }
    .status-text--invalid {
      color: #fcd34d;
    }

    .status-last-move {
      font-size: 0.75rem;
      font-family: var(--font-mono);
      color: #94a3b8;
    }

    .share-field {
      display: flex;
      flex-direction: column;
      gap: 0.375rem;
    }

    .share-field-label {
      font-size: 0.75rem;
      font-weight: 600;
      color: #cbd5e1;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .copied-badge {
      color: #34d399;
      font-weight: 700;
      text-transform: none;
      letter-spacing: normal;
      font-size: 0.75rem;
    }

    .share-input-row {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .share-input {
      width: 100%;
      padding: 0.5rem 0.75rem;
      background: #020617;
      border: 1px solid #334155;
      border-radius: 0.5rem;
      font-size: 0.75rem;
      font-family: var(--font-mono);
      user-select: all;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .share-input:focus {
      outline: none;
    }

    .share-input--cyan {
      color: #e2e8f0;
    }

    .share-input--cyan:focus {
      border-color: #06b6d4;
    }

    .share-input--amber {
      color: #fcd34d;
    }

    .share-input--amber:focus {
      border-color: #f59e0b;
    }

    .share-input--muted {
      color: #94a3b8;
    }

    .copy-primary-btn {
      padding: 0.5rem 0.875rem;
      background: #0891b2;
      color: #ffffff;
      border-radius: 0.5rem;
      font-size: 0.75rem;
      font-weight: 600;
      transition: background-color 0.15s ease;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      gap: 0.375rem;
      box-shadow: 0 10px 15px rgba(8, 145, 178, 0.2);
    }

    .copy-primary-btn:hover {
      background: #06b6d4;
    }

    .copy-secondary-btn {
      padding: 0.5rem 0.75rem;
      background: #1e293b;
      color: #e2e8f0;
      border-radius: 0.5rem;
      font-size: 0.75rem;
      font-weight: 600;
      transition: background-color 0.15s ease;
      flex-shrink: 0;
    }

    .copy-secondary-btn:hover {
      background: #334155;
    }

    .share-footer {
      padding-top: 0.5rem;
      border-top: 1px solid #1e293b;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
    }

    .social-links-row {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .social-pill {
      padding: 0.375rem 0.75rem;
      border-radius: 0.5rem;
      border: 1px solid;
      font-size: 0.75rem;
      font-weight: 600;
      transition: background-color 0.15s ease;
      display: flex;
      align-items: center;
      gap: 0.375rem;
      text-decoration: none;
    }

    .social-pill--whatsapp {
      background: rgba(2, 44, 34, 0.7);
      border-color: rgba(4, 120, 87, 0.6);
      color: #34d399;
    }

    .social-pill--whatsapp:hover {
      background: #064e3b;
    }

    .social-pill--telegram {
      background: rgba(8, 47, 73, 0.7);
      border-color: rgba(3, 105, 161, 0.6);
      color: #38bdf8;
    }

    .social-pill--telegram:hover {
      background: #0c4a6e;
    }

    .social-pill--x {
      background: #1e293b;
      border-color: #334155;
      color: #e2e8f0;
    }

    .social-pill--x:hover {
      background: #334155;
    }

    .native-share-btn {
      padding: 0.375rem 0.875rem;
      border-radius: 0.5rem;
      background: #4f46e5;
      color: #ffffff;
      font-size: 0.75rem;
      font-weight: 600;
      transition: background-color 0.15s ease;
      display: flex;
      align-items: center;
      gap: 0.375rem;
    }

    .native-share-btn:hover {
      background: #6366f1;
    }
  `,
})
export class ShareModalComponent {
  private readonly cubeStateService = inject(CubeStateService);
  private readonly languageService = inject(LanguageService);
  private readonly shareService = inject(ShareService);
  private readonly toastService = inject(ToastService);

  readonly isOpen = input.required<boolean>();
  readonly close = output<void>();

  readonly t = this.languageService.t;
  readonly language = this.languageService.language;
  readonly isSolved = this.cubeStateService.isSolved;
  readonly isSolvable = this.cubeStateService.isSolvable;
  readonly lastMove = this.cubeStateService.lastMove;
  readonly canNativeShare = this.shareService.canNativeShare;

  readonly isLinkCopied = signal<boolean>(false);
  readonly isMovesCopied = signal<boolean>(false);
  readonly isFaceletsCopied = signal<boolean>(false);

  readonly shareUrl = computed<string>(() => {
    this.isOpen();
    this.cubeStateService.cubeState();
    return this.cubeStateService.getShareUrl();
  });

  readonly shareFaceletStr = computed<string>(() => {
    return this.cubeStateService.get54FaceletString(this.cubeStateService.cubeState());
  });

  readonly shareMoves = computed<string>(() => {
    const history = this.cubeStateService.moveHistory();
    const cleanMoves: string[] = [];
    for (const item of history) {
      const parsed = RubikGroupAlgebra.parseAlgorithm(item);
      cleanMoves.push(...parsed);
    }
    return cleanMoves.join(' ');
  });

  readonly whatsAppShareUrl = computed<string>(() =>
    this.shareService.getWhatsAppShareUrl(this.shareUrl(), this.language()),
  );

  readonly telegramShareUrl = computed<string>(() =>
    this.shareService.getTelegramShareUrl(this.shareUrl(), this.language()),
  );

  readonly xShareUrl = computed<string>(() =>
    this.shareService.getXShareUrl(this.shareUrl(), this.language()),
  );

  selectInput(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    target?.select();
  }

  async copyShareLink(): Promise<void> {
    const url = this.shareUrl();
    if (!url) return;
    await this.shareService.copyToClipboard(url);
    this.isLinkCopied.set(true);
    this.toastService.show(this.t().shareLinkCopied);
    setTimeout(() => this.isLinkCopied.set(false), 2500);
  }

  async copyMoves(): Promise<void> {
    const moves = this.shareMoves();
    if (!moves) return;
    await this.shareService.copyToClipboard(moves);
    this.isMovesCopied.set(true);
    this.toastService.show(this.t().shareLinkCopied);
    setTimeout(() => this.isMovesCopied.set(false), 2500);
  }

  async copyFacelets(): Promise<void> {
    const facelets = this.shareFaceletStr();
    if (!facelets) return;
    await this.shareService.copyToClipboard(facelets);
    this.isFaceletsCopied.set(true);
    this.toastService.show(this.t().shareLinkCopied);
    setTimeout(() => this.isFaceletsCopied.set(false), 2500);
  }

  async shareViaNative(): Promise<void> {
    await this.shareService.shareViaNative(this.shareUrl(), this.language());
  }
}
