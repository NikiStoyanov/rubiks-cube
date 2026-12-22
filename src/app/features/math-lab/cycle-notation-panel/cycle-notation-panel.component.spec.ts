import { TestBed } from '@angular/core/testing';
import { CycleNotationPanelComponent } from './cycle-notation-panel.component';
import { RubikGroupAlgebra } from '../../../core/math/group-algebra';
import { LanguageService } from '../../../core/i18n/language.service';

describe('CycleNotationPanelComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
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
    expect(el.querySelectorAll('.cycle-len-chip').length).toBe(2);
    expect(el.querySelector('.cycles-legend-bar')).not.toBeNull();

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

    const toggleBtn = fixture.nativeElement.querySelector(
      '.vectors-toggle-btn',
    ) as HTMLButtonElement;
    expect(toggleBtn.classList.contains('is-active')).toBe(true);
    toggleBtn.click();
    expect(emitted).toEqual([false]);
    sub.unsubscribe();
  });

  it('filters between all, corners-only, edges-only, and switches analysis scope', () => {
    const fixture = TestBed.createComponent(CycleNotationPanelComponent);
    const identity = RubikGroupAlgebra.createIdentityState();
    const afterR = RubikGroupAlgebra.applyMove(identity, 'R');
    const analysis = RubikGroupAlgebra.analyzeTransformation(identity, afterR, 'R');

    fixture.componentRef.setInput('analysis', analysis);
    fixture.componentRef.setInput('showCycleArrows', true);
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    const filterButtons = el.querySelectorAll<HTMLButtonElement>('.cycle-filter-btn');
    const scopeButtons = el.querySelectorAll<HTMLButtonElement>('.cycle-scope-btn');

    filterButtons[1].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.cycleFilter()).toBe('corners');
    expect(el.querySelector('.cycle-box--edge')).toBeNull();

    filterButtons[2].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.cycleFilter()).toBe('edges');
    expect(el.querySelector('.cycle-box--corner')).toBeNull();

    filterButtons[0].click();
    scopeButtons[1].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.cycleFilter()).toBe('all');
    expect(fixture.componentInstance.cycleScope()).toBe('last');
  });
});
