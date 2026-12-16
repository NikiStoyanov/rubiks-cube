import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { CubeMovesGuideComponent, MOVE_PREVIEW_CATALOG } from './cube-moves-guide.component';
import { CubeMoveVisualComponent, MoveVisualVariant } from '../cube-move-visual/cube-move-visual.component';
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
      -Math.PI / 4
    );
    expect(polysMid.length).toBeGreaterThan(27);
    const polysDone = comp.buildAnimated3DSlicePolys(
      { axis: 'x', sliceCoord: 1, targetAngleRad: -Math.PI / 2 },
      -Math.PI / 2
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
    expect(el.querySelectorAll('.stat-item').length).toBe(4);
    expect(el.querySelector('app-cube-moves-guide')).toBeTruthy();
    expect(el.querySelectorAll('.move-preview-card').length).toBe(24);
    expect(el.querySelectorAll('.move-hover-status').length).toBe(24);
    expect(el.querySelector('.guide-close-btn')).toBeNull();
    expect(el.querySelector('.guide-tutorial-link')).toBeTruthy();
  });
});
