import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { CubeMovesGuideComponent, MOVE_PREVIEW_CATALOG } from './cube-moves-guide.component';
import { CubeStateService } from '../../../core/services/cube-state.service';
import { RubikGroupAlgebra } from '../../../core/math/group-algebra';

describe('CubeMovesGuideComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CubeMovesGuideComponent],
    }).compileComponents();
  });

  it('filters move categories and previews moves on hover/focus/click without mutating global cube state', () => {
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
    fixture.detectChanges();

    const cards = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>(
      'button.move-preview-card',
    );
    expect(cards.length).toBe(24);

    cards[0].dispatchEvent(new Event('mouseenter'));
    fixture.detectChanges();
    expect(component.hoveredMove()).toBe(MOVE_PREVIEW_CATALOG[0].code);
    expect(cards[0].classList.contains('is-hovered')).toBe(true);
    expect(cards[0].getAttribute('aria-pressed')).toBe('true');

    cards[0].dispatchEvent(new Event('mouseleave'));
    fixture.detectChanges();
    expect(component.hoveredMove()).toBeNull();

    // Click toggles preview cleanly for touch & keyboard users
    cards[1].click();
    fixture.detectChanges();
    expect(component.hoveredMove()).toBe(MOVE_PREVIEW_CATALOG[1].code);
    cards[1].click();
    fixture.detectChanges();
    expect(component.hoveredMove()).toBeNull();

    expect(applySpy).not.toHaveBeenCalled();
    expect(cubeStateService.cubeState()).toEqual(stateBefore);
    expect(cubeStateService.moveHistory()).toEqual(historyBefore);
  }, 15000);
});
