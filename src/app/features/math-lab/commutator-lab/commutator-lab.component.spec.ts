import { TestBed } from '@angular/core/testing';
import { CommutatorLabComponent } from './commutator-lab.component';
import { LanguageService } from '../../../core/i18n/language.service';

describe('CommutatorLabComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [CommutatorLabComponent],
    }).compileComponents();
  });

  it('renders commutator formula tokens and 4 breakdown steps by default', () => {
    const fixture = TestBed.createComponent(CommutatorLabComponent);
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    const tokens = Array.from(el.querySelectorAll('.formula-move-chip')).map((n) =>
      n.textContent?.trim(),
    );
    expect(tokens).toEqual(['R', 'U', "R'", "U'"]);

    const steps = Array.from(el.querySelectorAll('.step-card-val')).map((n) =>
      n.textContent?.trim(),
    );
    expect(steps).toEqual(['R', 'U', "R'", "U'"]);
  });

  it('switches to conjugate mode (3 steps) and marks matching preset active', () => {
    const fixture = TestBed.createComponent(CommutatorLabComponent);
    const langService = TestBed.inject(LanguageService);
    langService.setLanguage('en');
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    const modeTabs = el.querySelectorAll<HTMLButtonElement>('.mode-tab');
    modeTabs[1].click();
    fixture.detectChanges();

    expect(fixture.componentInstance.mode()).toBe('conjugate');
    expect(el.querySelectorAll('.step-card').length).toBe(3);

    const presets = el.querySelectorAll<HTMLButtonElement>('.preset-btn');
    presets[0].click();
    fixture.detectChanges();
    expect(presets[0].classList.contains('is-active')).toBe(true);
  });

  it('swaps operations A and B and emits expanded sequence on Apply', () => {
    const fixture = TestBed.createComponent(CommutatorLabComponent);
    fixture.detectChanges();

    const emitted: string[] = [];
    const sub = fixture.componentInstance.applyAlgorithm.subscribe((alg) => emitted.push(alg));

    const el: HTMLElement = fixture.nativeElement;
    el.querySelector<HTMLButtonElement>('.swap-btn')!.click();
    fixture.detectChanges();

    expect(fixture.componentInstance.algoA()).toBe('U');
    expect(fixture.componentInstance.algoB()).toBe('R');

    const applyBtn = el.querySelector<HTMLButtonElement>('.apply-btn')!;
    applyBtn.click();
    expect(emitted).toEqual(["U R U' R'"]);

    fixture.componentRef.setInput('isAnimating', true);
    fixture.detectChanges();
    expect(applyBtn.disabled).toBe(true);

    sub.unsubscribe();
  });
});
