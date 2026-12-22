import { TestBed } from '@angular/core/testing';
import { MathConceptsComponent } from './math-concepts.component';
import { CubeStateService } from '../../../core/services/cube-state.service';

describe('MathConceptsComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MathConceptsComponent],
    }).compileComponents();
  });

  it('renders sr-only h1, WAI-ARIA tablist/tabpanel, and switches across all 6 concept modules', () => {
    const fixture = TestBed.createComponent(MathConceptsComponent);
    const cubeState = TestBed.inject(CubeStateService);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('h1').length).toBe(1);
    const tablist = el.querySelector('[role="tablist"]')!;
    const tabs = Array.from(tablist.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    expect(tabs.length).toBe(6);

    const expectedSelectors = [
      'app-orbit-visualizer',
      'app-stabilizer-inspector',
      'app-cycle-notation-panel',
      'app-commutator-lab',
      'app-order-cycle-stepper',
      'app-subgroup-explorer',
    ];

    tabs.forEach((tab, idx) => {
      tab.click();
      fixture.detectChanges();
      expect(tab.getAttribute('aria-selected')).toBe('true');
      expect(tab.getAttribute('tabindex')).toBe('0');
      expect(el.querySelector(expectedSelectors[idx])).not.toBeNull();
    });

    // Delegates child outputs to CubeStateService
    fixture.componentInstance.handleSelectPiece({ type: 'edge', id: 3 });
    expect(cubeState.selectedPieceType()).toBe('edge');
    expect(cubeState.selectedPieceId()).toBe(3);

    fixture.componentInstance.handleSelectSubgroup('two_gen');
    expect(cubeState.activeSubgroupId()).toBe('two_gen');

    fixture.componentInstance.handleApplyMove('R');
    expect(cubeState.lastMove()).toBe('R');

    fixture.componentInstance.handleApplyAlgorithm('U2');
    expect(cubeState.lastMove()).toBe('U2');

    fixture.componentInstance.handleToggleCycleArrows(false);
    expect(cubeState.showCycleArrows()).toBe(false);

    fixture.componentInstance.handleCycleFilterChange('edges');
    expect(cubeState.cycleFilter()).toBe('edges');

    fixture.componentInstance.handleCycleScopeChange('last');
    expect(cubeState.cycleScope()).toBe('last');
  });
});
