import { TestBed } from '@angular/core/testing';
import { CubeMoveVisualComponent } from './cube-move-visual.component';
import { type MoveVisualVariant } from './cube-move-visual.data';
import { MOVE_PREVIEW_CATALOG } from '../../../features/home/cube-moves-guide/cube-moves-guide.component';
import { FACE_COLORS } from '../../../core/math/group-algebra';
import { CubeStateService } from '../../../core/services/cube-state.service';

describe('CubeMoveVisualComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CubeMoveVisualComponent],
    }).compileComponents();
  });

  it('renders isometric SVGs for all hold/clock variants and all 24 standard moves', () => {
    const fixture = TestBed.createComponent(CubeMoveVisualComponent);
    const comp = fixture.componentInstance;

    const variants: MoveVisualVariant[] = [
      'scrambled',
      'hold-home',
      'hold-daisy',
      'hold-solve',
      'clock-cw',
      'clock-ccw',
      'clock-double',
    ];

    for (const v of variants) {
      fixture.componentRef.setInput('variant', v);
      fixture.detectChanges();
      const svg = (fixture.nativeElement as HTMLElement).querySelector('svg');
      expect(svg).toBeTruthy();
      expect(svg!.querySelectorAll('polygon').length).toBeGreaterThanOrEqual(27);
      if (v === 'hold-home' || v === 'hold-daisy' || v === 'hold-solve') {
        const texts = Array.from(svg!.querySelectorAll('text'));
        expect(texts.length).toBeGreaterThanOrEqual(3);
      }
    }

    fixture.componentRef.setInput('variant', 'move');
    for (const item of MOVE_PREVIEW_CATALOG) {
      fixture.componentRef.setInput('move', item.code);
      fixture.detectChanges();
      const svg = (fixture.nativeElement as HTMLElement).querySelector('svg');
      expect(svg).toBeTruthy();
      expect(svg!.querySelectorAll('polygon').length).toBeGreaterThanOrEqual(27);
    }

    const polysMid = comp.buildAnimated3DSlicePolys(
      { axis: 'x', sliceCoord: 1, targetAngleRad: -Math.PI / 2 },
      -Math.PI / 4,
    );
    expect(polysMid.length).toBeGreaterThan(27);

    const polysDone = comp.buildAnimated3DSlicePolys(
      { axis: 'x', sliceCoord: 1, targetAngleRad: -Math.PI / 2 },
      -Math.PI / 2,
    );
    expect(polysDone.some((p) => p.fill === FACE_COLORS.D)).toBe(true);
    expect(polysDone.some((p) => p.fill === FACE_COLORS.F)).toBe(true);
    expect(polysDone.some((p) => p.fill === FACE_COLORS.R)).toBe(true);
  }, 15000);

  it('animates the Hero scrambled cube smoothly through solved state without mutating CubeStateService', () => {
    const fixture = TestBed.createComponent(CubeMoveVisualComponent);
    const comp = fixture.componentInstance;
    const cubeStateService = TestBed.inject(CubeStateService);
    const historyBefore = [...cubeStateService.moveHistory()];

    fixture.componentRef.setInput('variant', 'scrambled');
    fixture.componentRef.setInput('size', 'lg');
    fixture.componentRef.setInput('bare', true);
    fixture.detectChanges();

    const startFrame = comp.evaluateHeroFrame(0);
    expect(startFrame.move).toBeNull();
    expect(startFrame.angle).toBe(0);

    const midSolveFrame = comp.evaluateHeroFrame(600);
    expect(midSolveFrame.move).not.toBeNull();
    expect(Math.abs(midSolveFrame.angle)).toBeGreaterThan(0.005);

    comp.heroFrame.set(midSolveFrame);
    const animPolys = comp.animatedSlicePolygons();
    expect(animPolys).not.toBeNull();
    expect(animPolys!.length).toBeGreaterThan(27);

    const solvedFrame = comp.evaluateHeroFrame(4700);
    expect(solvedFrame.move).toBeNull();
    for (const [face, hex] of Object.entries(FACE_COLORS) as [keyof typeof FACE_COLORS, string][]) {
      for (const row of solvedFrame.net[face]) {
        for (const cell of row) {
          expect(cell.color).toBe(hex);
        }
      }
    }

    const rescrambleFrame = comp.evaluateHeroFrame(6150);
    expect(rescrambleFrame.move).not.toBeNull();
    expect(cubeStateService.moveHistory()).toEqual(historyBefore);
    fixture.destroy();
  });
});
