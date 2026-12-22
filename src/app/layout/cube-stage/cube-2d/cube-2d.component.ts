import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import {
  FaceName,
  Facelet2D,
  Net2DFaces,
  PieceType,
  StandardMove,
} from '../../../core/models/cube.models';
import { LanguageService } from '../../../core/i18n/language.service';
import { FACE_COLORS } from '../../../core/math/group-algebra';

@Component({
  selector: 'app-cube-2d',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  templateUrl: './cube-2d.component.html',
  styleUrl: './cube-2d.component.css',
})
export class Cube2DComponent implements AfterViewInit, OnDestroy {
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  private readonly ngZone = inject(NgZone);
  private readonly languageService = inject(LanguageService);

  readonly t = this.languageService.t;
  readonly faceColorMap = FACE_COLORS;

  readonly net = input<Net2DFaces | null>(null);
  readonly selectedPieceType = input<PieceType>('corner');
  readonly selectedPieceId = input<number>(0);
  readonly orbitPieces = input<{ type: 'corner' | 'edge'; id: number }[]>([]);
  readonly isAnimating = input<boolean>(false);
  readonly active = input<boolean>(true);
  readonly showHighlights = input<boolean>(true);
  readonly isPaintMode = input<boolean>(false);

  readonly pieceClick = output<{ type: PieceType; id: number }>();
  readonly faceMove = output<StandardMove>();
  readonly stickerPaint = output<{ face: FaceName; row: number; col: number }>();

  readonly netGrid = viewChild<ElementRef<HTMLElement>>('netGrid');
  readonly scale = signal<number>(1);
  private resizeObserver?: ResizeObserver;
  private scaleTimerId?: ReturnType<typeof setTimeout>;

  constructor() {
    effect(() => {
      if (this.active()) {
        requestAnimationFrame(() => this.updateScale());
        if (this.scaleTimerId) clearTimeout(this.scaleTimerId);
        this.scaleTimerId = setTimeout(() => this.updateScale(), 60);
      }
    });
  }

  ngAfterViewInit(): void {
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => {
        this.updateScale();
      });
      this.resizeObserver.observe(this.elementRef.nativeElement);
    }
    requestAnimationFrame(() => this.updateScale());
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    if (this.scaleTimerId) clearTimeout(this.scaleTimerId);
  }

  private updateScale(): void {
    const host = this.elementRef.nativeElement;
    const grid = this.netGrid()?.nativeElement;
    if (!host || !grid) return;

    const availWidth = Math.max(0, host.clientWidth - 12);
    const availHeight = Math.max(0, host.clientHeight - 12);

    const contentWidth = grid.offsetWidth || 442;
    const contentHeight = grid.offsetHeight || 390;

    if (contentWidth > 0 && contentHeight > 0 && availWidth > 0 && availHeight > 0) {
      const scaleX = availWidth / contentWidth;
      const scaleY = availHeight / contentHeight;
      const fittedScale = Math.min(1.15, Math.min(scaleX, scaleY));
      this.ngZone.run(() => {
        this.scale.set(Math.max(0.25, Number(fittedScale.toFixed(3))));
      });
    }
  }

  getFaceColor(face: FaceName): string {
    return this.faceColorMap[face] || '#94a3b8';
  }

  getFaceGrid(face: FaceName): Facelet2D[][] {
    const netData = this.net();
    if (netData && netData[face]) {
      return netData[face];
    }

    const rows: Facelet2D[][] = [];
    for (let r = 0; r < 3; r++) {
      const row: Facelet2D[] = [];
      for (let c = 0; c < 3; c++) {
        row.push({
          face,
          row: r,
          col: c,
          color: this.getFaceColor(face),
          pieceType: r === 1 && c === 1 ? 'center' : r === 1 || c === 1 ? 'edge' : 'corner',
          pieceId: 0,
        });
      }
      rows.push(row);
    }
    return rows;
  }

  getFaceLabel(face: FaceName): string {
    return this.t().faces[face].short;
  }

  getCWTitle(face: FaceName): string {
    return `${face} (${this.t().cwLabel})`;
  }

  getCCWTitle(face: FaceName): string {
    return `${face}' (${this.t().ccwLabel})`;
  }

  isStickerSelected(sticker: Facelet2D): boolean {
    if (!this.showHighlights() || sticker.pieceType === 'center') return false;
    return (
      sticker.pieceType === this.selectedPieceType() && sticker.pieceId === this.selectedPieceId()
    );
  }

  isStickerInOrbit(sticker: Facelet2D): boolean {
    if (!this.showHighlights() || sticker.pieceType === 'center') return false;
    return this.orbitPieces().some((p) => p.type === sticker.pieceType && p.id === sticker.pieceId);
  }

  getStickerClasses(sticker: Facelet2D): string {
    if (this.isStickerSelected(sticker)) {
      return 'is-selected';
    }
    if (this.isStickerInOrbit(sticker)) {
      return 'in-orbit';
    }
    return 'is-default';
  }

  getStickerTooltip(sticker: Facelet2D): string {
    const tr = this.t();
    if (this.isPaintMode()) {
      return this.languageService.format(tr.clickToPaintTemplate, { face: sticker.face });
    }
    if (sticker.pieceType === 'center') {
      return this.languageService.format(tr.centerTooltipTemplate, { face: sticker.face });
    }
    const typeLabel = sticker.pieceType === 'corner' ? tr.pieceTypeCorner : tr.pieceTypeEdge;
    return this.languageService.format(tr.pieceTooltipTemplate, {
      type: typeLabel,
      id: sticker.pieceId,
      name: sticker.name || '',
    });
  }

  onStickerClick(sticker: Facelet2D): void {
    if (this.isPaintMode()) {
      this.stickerPaint.emit({
        face: sticker.face,
        row: sticker.row,
        col: sticker.col,
      });
      return;
    }
    if (this.showHighlights() && sticker.pieceType !== 'center') {
      this.pieceClick.emit({
        type: sticker.pieceType,
        id: sticker.pieceId,
      });
    }
  }

  onFaceRotateCW(face: FaceName): void {
    this.faceMove.emit(face);
  }

  onFaceRotateCCW(face: FaceName): void {
    this.faceMove.emit(`${face}'` as StandardMove);
  }
}
