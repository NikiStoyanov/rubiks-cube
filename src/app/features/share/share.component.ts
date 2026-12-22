import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CubeStateService } from '../../core/services/cube-state.service';
import { LanguageService } from '../../core/i18n/language.service';
import { ShareService } from '../../core/services/share.service';
import { ToastService } from '../../core/services/toast.service';
import { RubikGroupAlgebra } from '../../core/math/group-algebra';

@Component({
  selector: 'app-share',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './share.component.html',
  styleUrl: './share.component.css',
})
export class ShareComponent {
  private readonly cubeStateService = inject(CubeStateService);
  private readonly languageService = inject(LanguageService);
  private readonly shareService = inject(ShareService);
  private readonly toastService = inject(ToastService);

  readonly t = this.languageService.t;
  readonly isSolved = this.cubeStateService.isSolved;
  readonly isSolvable = this.cubeStateService.isSolvable;
  readonly lastMoveDisplay = this.cubeStateService.lastMoveDisplay;
  readonly canNativeShare = this.shareService.canNativeShare;

  readonly isLinkCopied = signal<boolean>(false);
  readonly isMovesCopied = signal<boolean>(false);
  readonly isFaceletsCopied = signal<boolean>(false);

  readonly shareUrl = computed<string>(() => {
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
    this.shareService.getWhatsAppShareUrl(this.shareUrl()),
  );

  readonly telegramShareUrl = computed<string>(() =>
    this.shareService.getTelegramShareUrl(this.shareUrl()),
  );

  readonly xShareUrl = computed<string>(() => this.shareService.getXShareUrl(this.shareUrl()));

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
    await this.shareService.shareViaNative(this.shareUrl());
  }
}
