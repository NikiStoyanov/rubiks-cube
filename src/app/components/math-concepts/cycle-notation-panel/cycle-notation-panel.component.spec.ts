import { TestBed } from '@angular/core/testing';
import { CycleNotationPanelComponent } from './cycle-notation-panel.component';
import { RubikGroupAlgebra } from '../../../math/group-algebra';
import { LanguageService } from '../../../services/language.service';

describe('CycleNotationPanelComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CycleNotationPanelComponent],
    }).compileComponents();
  });

  it('renders empty guidance state when no move analysis is provided', () => {
    const fixture = TestBed.createComponent(CycleNotationPanelComponent);
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.cycle-empty-card')).not.toBeNull();
    expect(el.querySelector('.cycles-pair-grid')).toBeNull();
  });

  it('displays odd parity (-1) and even parity (+1) accurately with cycle breakdown', () => {
    const fixture = TestBed.createComponent(CycleNotationPanelComponent);
    const langService = TestBed.inject(LanguageService);
    langService.setLanguage('en');

    const identity = RubikGroupAlgebra.createIdentityState();
    const afterR = RubikGroupAlgebra.applyMove(identity, 'R');
    const oddAnalysis = RubikGroupAlgebra.analyzeTransformation(identity, afterR, 'R');

    fixture.componentRef.setInput('analysis', oddAnalysis);
    fixture.componentRef.setInput('lastMove', 'R');
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.cycle-empty-card')).toBeNull();
    expect(el.querySelector('.cycle-stat-card.is-odd')?.textContent).toContain('ODD (-1)');
    expect(el.querySelector('.active-move-token')?.textContent?.trim()).toBe('R');
    expect(el.querySelector('.cycle-box-count--amber')?.textContent).toContain('1');
    expect(el.querySelector('.cycle-box-count--cyan')?.textContent).toContain('1');
    expect(el.querySelectorAll('.cycle-len-chip').length).toBe(2);
    expect(el.querySelector('.cycles-legend-bar')).not.toBeNull();
    expect(el.querySelectorAll('.cycle-chain-card').length).toBe(2);
    expect(el.querySelectorAll('.cycle-node-pill').length).toBe(8);
    expect(el.querySelectorAll('.cycle-flow-arrow').length).toBe(6);
    expect(el.querySelectorAll('.cycle-loop-return').length).toBe(2);

    // Commutator R U R' U' yields an even permutation (+1)
    const afterSexy = RubikGroupAlgebra.applyAlgorithm(identity, "R U R' U'");
    const evenAnalysis = RubikGroupAlgebra.analyzeTransformation(identity, afterSexy, "R U R' U'");
    fixture.componentRef.setInput('analysis', evenAnalysis);
    fixture.componentRef.setInput('lastMove', "R U R' U'");
    fixture.detectChanges();

    expect(el.querySelector('.cycle-stat-card.is-even')?.textContent).toContain('EVEN (+1)');
    expect(el.querySelector('.cycle-stat-card.is-odd')).toBeNull();
  });

  it('emits toggled state when 3D vectors toggle button is clicked', () => {
    const fixture = TestBed.createComponent(CycleNotationPanelComponent);
    fixture.componentRef.setInput('showCycleArrows', true);
    fixture.detectChanges();

    const emitted: boolean[] = [];
    const sub = fixture.componentInstance.toggleCycleArrows.subscribe((v) => emitted.push(v));

    const el: HTMLElement = fixture.nativeElement;
    const toggleBtn = el.querySelector<HTMLButtonElement>('.vectors-toggle-btn')!;
    expect(toggleBtn.classList.contains('is-active')).toBe(true);

    toggleBtn.click();
    expect(emitted).toEqual([false]);

    sub.unsubscribe();
  });

  it('filters between all, corners-only, and edges-only cycle views', () => {
    const fixture = TestBed.createComponent(CycleNotationPanelComponent);
    const langService = TestBed.inject(LanguageService);
    langService.setLanguage('en');

    const identity = RubikGroupAlgebra.createIdentityState();
    const afterR = RubikGroupAlgebra.applyMove(identity, 'R');
    const analysis = RubikGroupAlgebra.analyzeTransformation(identity, afterR, 'R');

    fixture.componentRef.setInput('analysis', analysis);
    fixture.componentRef.setInput('showCycleArrows', true);
    fixture.detectChanges();

    const emittedFilters: string[] = [];
    const sub = fixture.componentInstance.cycleFilter.subscribe((f) => emittedFilters.push(f));

    const el: HTMLElement = fixture.nativeElement;
    const filterButtons = el.querySelectorAll<HTMLButtonElement>('.cycle-filter-btn');
    expect(filterButtons.length).toBe(3);

    // Default: both corner and edge boxes rendered
    expect(el.querySelector('.cycle-box--corner')).not.toBeNull();
    expect(el.querySelector('.cycle-box--edge')).not.toBeNull();
    expect(el.querySelector('.cycles-pair-grid')?.classList.contains('is-single')).toBe(false);

    // Select Corners only
    filterButtons[1].click();
    fixture.detectChanges();

    expect(fixture.componentInstance.cycleFilter()).toBe('corners');
    expect(el.querySelector('.cycle-box--corner')).not.toBeNull();
    expect(el.querySelector('.cycle-box--edge')).toBeNull();
    expect(el.querySelector('.cycles-pair-grid')?.classList.contains('is-single')).toBe(true);
    expect(el.querySelectorAll('.cycles-legend-item').length).toBe(1);
    expect(el.querySelector('.cycle-stat-card--cyan')?.classList.contains('is-dimmed')).toBe(true);

    // Select Edges only
    filterButtons[2].click();
    fixture.detectChanges();

    expect(fixture.componentInstance.cycleFilter()).toBe('edges');
    expect(el.querySelector('.cycle-box--corner')).toBeNull();
    expect(el.querySelector('.cycle-box--edge')).not.toBeNull();
    expect(el.querySelector('.cycles-pair-grid')?.classList.contains('is-single')).toBe(true);
    expect(el.querySelector('.cycle-stat-card--amber')?.classList.contains('is-dimmed')).toBe(true);

    // Back to All
    filterButtons[0].click();
    fixture.detectChanges();

    expect(fixture.componentInstance.cycleFilter()).toBe('all');
    expect(el.querySelector('.cycle-box--corner')).not.toBeNull();
    expect(el.querySelector('.cycle-box--edge')).not.toBeNull();
    expect(emittedFilters).toEqual(['corners', 'edges', 'all']);

    sub.unsubscribe();
  });
});
