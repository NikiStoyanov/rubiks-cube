import { TestBed } from '@angular/core/testing';
import { Cube2DComponent } from './cube-2d.component';
import { RubikGroupAlgebra } from '../../../core/math/group-algebra';

describe('Cube2DComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Cube2DComponent],
    }).compileComponents();
  });

  it('emits stickerPaint with face/row/col and hides face rotation buttons in paint mode', () => {
    const fixture = TestBed.createComponent(Cube2DComponent);
    const component = fixture.componentInstance;

    const net = RubikGroupAlgebra.compute2DNet(RubikGroupAlgebra.createIdentityState());
    fixture.componentRef.setInput('net', net);
    fixture.componentRef.setInput('isPaintMode', true);
    fixture.componentRef.setInput('showHighlights', false);
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.net-stage.paint-mode')).not.toBeNull();
    expect(el.querySelectorAll('.face-actions').length).toBe(0);

    const emitted: { face: string; row: number; col: number }[] = [];
    component.stickerPaint.subscribe((ev) => emitted.push(ev));

    const firstFaceStickers = el.querySelectorAll('.face-U .sticker-btn');
    expect(firstFaceStickers.length).toBe(9);
    (firstFaceStickers[0] as HTMLButtonElement).click();

    expect(emitted).toEqual([{ face: 'U', row: 0, col: 0 }]);
  }, 15000);

  it('emits faceMove CW/CCW and pieceClick with selection & orbit highlights when not painting', () => {
    const fixture = TestBed.createComponent(Cube2DComponent);
    const component = fixture.componentInstance;

    const net = RubikGroupAlgebra.compute2DNet(RubikGroupAlgebra.createIdentityState());
    fixture.componentRef.setInput('net', net);
    fixture.componentRef.setInput('isPaintMode', false);
    fixture.componentRef.setInput('showHighlights', true);
    fixture.componentRef.setInput('selectedPieceType', 'corner');
    fixture.componentRef.setInput('selectedPieceId', 0);
    fixture.componentRef.setInput('orbitPieces', [
      { type: 'corner', id: 0 },
      { type: 'corner', id: 1 },
    ]);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.face-rot-btn').length).toBe(12);
    expect(el.querySelectorAll('.sticker-btn.is-selected').length).toBe(3);
    expect(el.querySelectorAll('.sticker-btn.in-orbit').length).toBe(3);

    const moves: string[] = [];
    const pieces: { type: string; id: number }[] = [];
    component.faceMove.subscribe((m) => moves.push(m));
    component.pieceClick.subscribe((p) => pieces.push(p));

    const uRotBtns = el.querySelectorAll<HTMLButtonElement>('.face-U .face-rot-btn');
    uRotBtns[0].click();
    uRotBtns[1].click();
    expect(moves).toEqual(['U', "U'"]);

    // Click UFL corner sticker (U[2][0] -> index 6) and center sticker (index 4)
    const uStickers = el.querySelectorAll<HTMLButtonElement>('.face-U .sticker-btn');
    uStickers[4].click(); // center ignored
    uStickers[6].click(); // corner emitted
    expect(pieces).toEqual([{ type: 'corner', id: 0 }]);
  });

  it('falls back to solved face grids when net input is null and recomputes responsive scale', () => {
    const fixture = TestBed.createComponent(Cube2DComponent);
    const comp = fixture.componentInstance;
    fixture.componentRef.setInput('net', null);
    fixture.componentRef.setInput('showHighlights', false);
    fixture.detectChanges();

    const fallbackGrid = comp.getFaceGrid('U');
    expect(fallbackGrid.length).toBe(3);
    expect(fallbackGrid[1][1].pieceType).toBe('center');

    // Measure responsive scale when host & netGrid report positive dimensions
    const hostEl = fixture.nativeElement as HTMLElement;
    const gridEl = comp.netGrid()!.nativeElement;
    Object.defineProperty(hostEl, 'clientWidth', { value: 320, configurable: true });
    Object.defineProperty(hostEl, 'clientHeight', { value: 280, configurable: true });
    Object.defineProperty(gridEl, 'offsetWidth', { value: 442, configurable: true });
    Object.defineProperty(gridEl, 'offsetHeight', { value: 390, configurable: true });

    (comp as unknown as { updateScale: () => void }).updateScale();
    expect(comp.scale()).toBeGreaterThan(0.25);
    expect(comp.scale()).toBeLessThan(1);

    fixture.destroy();
  });
});
