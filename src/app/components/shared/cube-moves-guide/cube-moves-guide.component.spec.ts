import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { CubeMovesGuideComponent, MOVE_PREVIEW_CATALOG } from './cube-moves-guide.component';
import {
  CubeMoveVisualComponent,
  MoveVisualVariant,
} from '../cube-move-visual/cube-move-visual.component';
import { CubeStateService } from '../../../services/cube-state.service';
import { HomeComponent } from '../../home/home.component';
import { FACE_COLORS, RubikGroupAlgebra } from '../../../math/group-algebra';

describe('CubeMovesGuideComponent & CubeMoveVisualComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CubeMovesGuideComponent, CubeMoveVisualComponent, HomeComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('renders crisp isometric SVG previews for every hold variant and all 24 catalog moves', () => {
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
        expect(texts.every((t) => Number(t.getAttribute('font-size')) >= 14)).toBe(true);
      }
    }

    fixture.componentRef.setInput('variant', 'move');
    for (const item of MOVE_PREVIEW_CATALOG) {
      fixture.componentRef.setInput('move', item.code);
      fixture.detectChanges();
      const svg = (fixture.nativeElement as HTMLElement).querySelector('svg');
      expect(svg).toBeTruthy();
      expect(svg!.querySelectorAll('polygon').length).toBeGreaterThanOrEqual(27);
      expect(item.descBg.length).toBeGreaterThan(0);
      expect(item.descEn.length).toBeGreaterThan(0);
    }

    // Verify 3D animated slice geometry produces valid polygons mid-turn & at target turn with vivid stickers on top
    const polysMid = comp.buildAnimated3DSlicePolys(
      { axis: 'x', sliceCoord: 1, targetAngleRad: -Math.PI / 2 },
      -Math.PI / 4,
    );
    expect(polysMid.length).toBeGreaterThan(27);
    const polysDone = comp.buildAnimated3DSlicePolys(
      { axis: 'x', sliceCoord: 1, targetAngleRad: -Math.PI / 2 },
      -Math.PI / 2,
    );
    // At R (-90 deg), bottom White stickers move onto F and Front Green stickers move onto U!
    expect(polysDone.some((p) => p.fill === FACE_COLORS.D)).toBe(true);
    expect(polysDone.some((p) => p.fill === FACE_COLORS.F)).toBe(true);
    expect(polysDone.some((p) => p.fill === FACE_COLORS.R)).toBe(true);
  }, 15000);

  it('previews moves on hover without mutating global cube state', () => {
    const fixture = TestBed.createComponent(CubeMovesGuideComponent);
    const component = fixture.componentInstance;
    const cubeStateService = TestBed.inject(CubeStateService);

    cubeStateService.applyAlgorithm('R U');
    const stateBefore = RubikGroupAlgebra.cloneState(cubeStateService.cubeState());
    const historyBefore = [...cubeStateService.moveHistory()];
    const applySpy = vi.spyOn(cubeStateService, 'applyMove');

    fixture.detectChanges();
    expect(component.filteredMoves().length).toBe(24);

    component.setCategory('basic');
    expect(component.filteredMoves().length).toBe(12);
    component.setCategory('double');
    expect(component.filteredMoves().length).toBe(6);
    component.setCategory('slice');
    expect(component.filteredMoves().length).toBe(6);
    component.setCategory('all');

    // Hover & leave over a card must activate card preview only without calling applyMove or changing cubeState
    const cards = (fixture.nativeElement as HTMLElement).querySelectorAll('.move-preview-card');
    expect(cards.length).toBe(24);
    cards[0].dispatchEvent(new Event('mouseenter'));
    fixture.detectChanges();
    expect(component.hoveredMove()).toBe(MOVE_PREVIEW_CATALOG[0].code);
    expect(cards[0].classList.contains('is-hovered')).toBe(true);

    cards[0].dispatchEvent(new Event('mouseleave'));
    fixture.detectChanges();
    expect(component.hoveredMove()).toBeNull();
    expect(applySpy).not.toHaveBeenCalled();
    expect(cubeStateService.cubeState()).toEqual(stateBefore);
    expect(cubeStateService.moveHistory()).toEqual(historyBefore);
  }, 15000);

  it('renders HomeComponent directly as the full-screen visual guide with hero section and hover previews', () => {
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('section.hero-card')).toBeTruthy();
    expect(el.querySelector('h1.hero-title')?.textContent?.trim().length).toBeGreaterThan(0);
    expect(el.querySelector('a.hero-cta-primary')).toBeTruthy();
    expect(el.querySelectorAll('.stat-item').length).toBe(3);
    const heroPanel = el.querySelector('.hero-visual-panel');
    expect(heroPanel).toBeTruthy();
    expect(heroPanel!.querySelector('.hero-visual-caption')).toBeNull();
    expect(heroPanel!.querySelector('.move-visual-box.bare.size-lg')).toBeTruthy();
    const heroSvg = heroPanel!.querySelector('svg');
    expect(heroSvg).toBeTruthy();
    expect(heroSvg!.querySelectorAll('text').length).toBe(0);
    const stickerFills = new Set(
      Array.from(heroSvg!.querySelectorAll('polygon')).map((p) => p.getAttribute('fill')),
    );
    for (const faceColor of Object.values(FACE_COLORS)) {
      expect(stickerFills.has(faceColor)).toBe(true);
    }
    expect(el.querySelector('app-cube-moves-guide')).toBeTruthy();
    const holdVisualBoxes = Array.from(el.querySelectorAll('.hold-cards-grid .move-visual-box'));
    expect(holdVisualBoxes.length).toBe(4);
    expect(holdVisualBoxes.every((box) => box.classList.contains('size-lg'))).toBe(true);
    expect(el.querySelectorAll('.hold-cards-grid .clock-code').length).toBe(2);
    expect(el.querySelectorAll('.hold-cards-grid .clock-caption').length).toBe(2);
    expect(el.querySelectorAll('.hold-cards-grid .hold-visual-stage').length).toBe(3);
    expect(el.querySelectorAll('.hold-cards-grid .hold-card-text').length).toBe(3);
    expect(el.querySelectorAll('.move-preview-card').length).toBe(24);
    expect(el.querySelectorAll('.move-card-visual').length).toBe(24);
    expect(el.querySelectorAll('.move-code-badge').length).toBe(24);
    expect(el.querySelectorAll('h1').length).toBe(1);
    expect(el.querySelectorAll('h2').length).toBe(2);
    expect(el.querySelectorAll('h3').length).toBe(27);
    expect(el.querySelector('.guide-close-btn')).toBeNull();
    expect(el.querySelectorAll('.hold-visual-card').length).toBe(3);
    fixture.destroy();
  });

  it('animates the Hero scrambled cube smoothly through solved state with full vivid stickers', () => {
    const fixture = TestBed.createComponent(CubeMoveVisualComponent);
    const comp = fixture.componentInstance;
    const cubeStateService = TestBed.inject(CubeStateService);
    const historyBefore = [...cubeStateService.moveHistory()];

    fixture.componentRef.setInput('variant', 'scrambled');
    fixture.componentRef.setInput('size', 'lg');
    fixture.componentRef.setInput('bare', true);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.move-visual-box.bare.size-lg')).toBeTruthy();

    // 1. Initial frame is scrambled and idle
    const startFrame = comp.evaluateHeroFrame(0);
    expect(startFrame.move).toBeNull();
    expect(startFrame.angle).toBe(0);
    const isStartSolved = (
      Object.entries(FACE_COLORS) as [keyof typeof FACE_COLORS, string][]
    ).every(([face, hex]) =>
      startFrame.net[face].every((row) => row.every((cell) => cell.color === hex)),
    );
    expect(isStartSolved).toBe(false);

    // 2. Mid-solve frame has active move + non-zero angle + vivid 3D slice polygons (no muted cells)
    const midSolveFrame = comp.evaluateHeroFrame(600);
    expect(midSolveFrame.move).not.toBeNull();
    expect(Math.abs(midSolveFrame.angle)).toBeGreaterThan(0.005);

    comp.heroFrame.set(midSolveFrame);
    const animPolys = comp.animatedSlicePolygons();
    expect(animPolys).not.toBeNull();
    expect(animPolys!.length).toBeGreaterThan(27);
    expect(animPolys!.some((p) => p.fill === '#293548')).toBe(false);
    const animFills = new Set(animPolys!.map((p) => p.fill));
    expect(Object.values(FACE_COLORS).some((hex) => animFills.has(hex))).toBe(true);

    // 3. Showcase pause reaches exact solved identity across all 6 faces
    const solvedFrame = comp.evaluateHeroFrame(4700);
    expect(solvedFrame.move).toBeNull();
    expect(solvedFrame.angle).toBe(0);
    for (const [face, hex] of Object.entries(FACE_COLORS) as [keyof typeof FACE_COLORS, string][]) {
      for (const row of solvedFrame.net[face]) {
        for (const cell of row) {
          expect(cell.color).toBe(hex);
        }
      }
    }

    // 4. Re-scramble phase continues looping cleanly without touching global CubeStateService
    const rescrambleFrame = comp.evaluateHeroFrame(6150);
    expect(rescrambleFrame.move).not.toBeNull();
    expect(Math.abs(rescrambleFrame.angle)).toBeGreaterThan(0.005);
    expect(cubeStateService.moveHistory()).toEqual(historyBefore);

    fixture.destroy();
  });
});
