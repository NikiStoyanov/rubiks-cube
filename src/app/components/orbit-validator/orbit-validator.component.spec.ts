import { TestBed } from '@angular/core/testing';
import { OrbitValidatorComponent } from './orbit-validator.component';
import { CubeStateService } from '../../services/cube-state.service';
import { LanguageService } from '../../services/language.service';

describe('OrbitValidatorComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OrbitValidatorComponent],
    }).compileComponents();
  });

  it('renders valid Orbit status, 3 conserved invariants, and all 12 coset tiles', () => {
    const fixture = TestBed.createComponent(OrbitValidatorComponent);
    const service = TestBed.inject(CubeStateService);
    const langService = TestBed.inject(LanguageService);
    langService.setLanguage('en');
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.val-status-hero.is-valid')).not.toBeNull();
    expect(el.querySelectorAll('.invariant-card.is-ok').length).toBe(3);
    expect(el.querySelectorAll('.coset-tile').length).toBe(12);
    expect(el.querySelector('.coset-tile.is-solvable.is-current')).not.toBeNull();
    expect(el.querySelector('.btn-repair')).toBeNull();
    const katexBoxes = el.querySelectorAll('.invariant-katex');
    expect(katexBoxes[0]?.textContent).toContain('= 0');
    expect(katexBoxes[1]?.textContent).toContain('= 0');

    // Legal turns preserve mod invariants while updating the raw orientation sums
    service.applyAlgorithm('F');
    fixture.detectChanges();
    expect(service.orbitValidation().cornerTwistRawSum).toBe(6);
    expect(service.orbitValidation().cornerTwistSum).toBe(0);
    expect(service.orbitValidation().edgeFlipRawSum).toBe(4);
    expect(service.orbitValidation().edgeFlipSum).toBe(0);
    expect(katexBoxes[0]?.textContent).toContain('= 6');
    expect(katexBoxes[1]?.textContent).toContain('= 4');
  });

  it('simulates mechanical twist, flip, and parity swap violations and repairs back to Coset #0', () => {
    const fixture = TestBed.createComponent(OrbitValidatorComponent);
    const service = TestBed.inject(CubeStateService);
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    const simButtons = el.querySelectorAll<HTMLButtonElement>('.sim-btn');
    expect(simButtons.length).toBe(3);

    // Twist corner -> Coset #4, invariant 1 violated
    simButtons[0].click();
    fixture.detectChanges();
    expect(service.orbitValidation().cosetIndex).toBe(4);
    expect(el.querySelector('.val-status-hero.is-invalid')).not.toBeNull();
    expect(el.querySelector('.sim-btn--amber')?.classList.contains('is-violating')).toBe(true);
    expect(el.querySelector('.btn-repair')).not.toBeNull();

    // Flip edge -> Coset #6
    simButtons[1].click();
    fixture.detectChanges();
    expect(service.orbitValidation().cosetIndex).toBe(6);

    // Swap 2 corners -> Coset #7 (all 3 invariants violated)
    simButtons[2].click();
    fixture.detectChanges();
    expect(service.orbitValidation().cosetIndex).toBe(7);
    expect(el.querySelectorAll('.invariant-card.is-violated').length).toBe(3);

    // Repair restores Coset #0 cleanly
    const repairBtn = el.querySelector<HTMLButtonElement>('.btn-repair')!;
    repairBtn.click();
    fixture.detectChanges();
    expect(service.orbitValidation().cosetIndex).toBe(0);
    expect(service.orbitValidation().isValidOrbit).toBe(true);
    expect(el.querySelector('.btn-repair')).toBeNull();
  });

  it('applies any clicked coset from the 12-coset quotient matrix directly', () => {
    const fixture = TestBed.createComponent(OrbitValidatorComponent);
    const service = TestBed.inject(CubeStateService);
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    const tiles = el.querySelectorAll<HTMLButtonElement>('.coset-tile');
    expect(tiles.length).toBe(12);

    tiles[9].click();
    fixture.detectChanges();

    expect(service.orbitValidation().cosetIndex).toBe(9);
    expect(service.orbitValidation().cornerTwistRawSum).toBe(2);
    expect(service.orbitValidation().cornerTwistSum).toBe(2);
    expect(service.orbitValidation().edgeFlipRawSum).toBe(0);
    expect(service.orbitValidation().edgeFlipSum).toBe(0);
    expect(service.orbitValidation().isParityValid).toBe(false);
    expect(tiles[9].classList.contains('is-current')).toBe(true);
  });
});
