import {
  Component,
  ChangeDetectionStrategy,
  inject,
  input,
  output,
  ElementRef,
  viewChild,
  signal,
  AfterViewInit,
  OnDestroy,
  effect,
  NgZone,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FaceName, Facelet2D, Net2DFaces, PieceType, StandardMove } from '../../../types/cube';
import { LanguageService } from '../../../services/language.service';
import { FACE_COLORS } from '../../../math/group-algebra';

@Component({
  selector: 'app-cube-2d',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  templateUrl: './cube-2d.component.html',
  styleUrl: './cube-2d.component.css',
})
export class Cube2DComponent implements AfterViewInit, OnDestroy {
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  private readonly ngZone = inject(NgZone);
  private languageService = inject(LanguageService);
  readonly language = this.languageService.language;
  readonly t = this.languageService.t;
  readonly faceColorMap = FACE_COLORS;

  net = input<Net2DFaces | null>(null);
  selectedPieceType = input<PieceType>('corner');
  selectedPieceId = input<number>(0);
  orbitPieces = input<{ type: 'corner' | 'edge'; id: number }[]>([]);
  isAnimating = input<boolean>(false);
  active = input<boolean>(true);
  showHighlights = input<boolean>(true);
  isPaintMode = input<boolean>(false);

  pieceClick = output<{ type: PieceType; id: number }>();
  faceMove = output<StandardMove>();
  stickerPaint = output<{ face: FaceName; row: number; col: number }>();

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

  getFaceColor(face: string): string {
    const f = face as FaceName;
    return this.faceColorMap[f] || '#94a3b8';
  }

  getFaceGrid(face: string): Facelet2D[][] {
    const f = face as FaceName;
    const netData = this.net();
    if (netData && netData[f]) {
      return netData[f];
    }

    // Default solved 3x3 fallback
    const rows: Facelet2D[][] = [];
    for (let r = 0; r < 3; r++) {
      const row: Facelet2D[] = [];
      for (let c = 0; c < 3; c++) {
        row.push({
          face: f,
          row: r,
          col: c,
          color: this.getFaceColor(f),
          pieceType: r === 1 && c === 1 ? 'center' : r === 1 || c === 1 ? 'edge' : 'corner',
          pieceId: 0,
        });
      }
      rows.push(row);
    }
    return rows;
  }

  getFaceLabel(face: string): string {
    const isBg = this.language() === 'bg';
    switch (face) {
      case 'U':
        return isBg ? 'Горе' : 'Up';
      case 'D':
        return isBg ? 'Долу' : 'Down';
      case 'F':
        return isBg ? 'Предна' : 'Front';
      case 'B':
        return isBg ? 'Задна' : 'Back';
      case 'L':
        return isBg ? 'Лява' : 'Left';
      case 'R':
        return isBg ? 'Дясна' : 'Right';
      default:
        return face;
    }
  }

  getCWTitle(face: string): string {
    const isBg = this.language() === 'bg';
    return isBg ? `${face} (по часовника)` : `${face} (Clockwise)`;
  }

  getCCWTitle(face: string): string {
    const isBg = this.language() === 'bg';
    return isBg ? `${face}' (обратно на часовника)` : `${face}' (Counter-Clockwise)`;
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
    const isBg = this.language() === 'bg';
    if (this.isPaintMode()) {
      return isBg ? `Кликнете за оцветяване (${sticker.face})` : `Click to paint (${sticker.face})`;
    }
    if (sticker.pieceType === 'center') {
      return `${isBg ? 'Център' : 'Center'} ${sticker.face}`;
    }
    const typeLabel =
      sticker.pieceType === 'corner' ? (isBg ? 'Връх' : 'Corner') : isBg ? 'Ръб' : 'Edge';
    return `${typeLabel} #${sticker.pieceId} (${sticker.name || ''})`;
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

  onFaceRotateCW(face: string): void {
    const move = face as StandardMove;
    this.faceMove.emit(move);
  }

  onFaceRotateCCW(face: string): void {
    const move = `${face}'` as StandardMove;
    this.faceMove.emit(move);
  }
}
