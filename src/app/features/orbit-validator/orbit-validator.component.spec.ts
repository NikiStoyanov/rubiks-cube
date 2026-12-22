import { TestBed } from '@angular/core/testing';
import { OrbitValidatorComponent } from './orbit-validator.component';
import { CubeStateService } from '../../core/services/cube-state.service';
import { LanguageService } from '../../core/i18n/language.service';

describe('OrbitValidatorComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OrbitValidatorComponent],
    }).compileComponents();
  });

  it('renders sr-only h1, valid Orbit status, 3 conserved invariants, and all 12 accessible coset tiles', () => {
    const fixture = TestBed.createComponent(OrbitValidatorComponent);
    const service = TestBed.inject(CubeStateService);
    const langService = TestBed.inject(LanguageService);
    langService.setLanguage('en');
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelectorAll('h1').length).toBe(1);
    expect(el.querySelector('.val-status-hero.is-valid')).not.toBeNull();
    expect(el.querySelectorAll('.invariant-card.is-ok').length).toBe(3);
    expect(el.querySelectorAll('.coset-tile').length).toBe(12);
    expect(el.querySelector('.coset-tile.is-solvable.is-current')).not.toBeNull();
    expect(el.querySelector('.btn-repair')).toBeNull();

    service.applyAlgorithm('F');
    fixture.detectChanges();
    expect(service.orbitValidation().cornerTwistRawSum).toBe(6);
    expect(service.orbitValidation().edgeFlipRawSum).toBe(4);
    expect(el.querySelector('.btn-reset-solved')).not.toBeNull();

    el.querySelector<HTMLButtonElement>('.btn-reset-solved')!.click();
    expect(service.isSolved()).toBe(true);
  });

  it('simulates twist, flip, and parity swap violations and repairs back to Coset #0', () => {
    const fixture = TestBed.createComponent(OrbitValidatorComponent);
    const service = TestBed.inject(CubeStateService);
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    const simButtons = el.querySelectorAll<HTMLButtonElement>('.sim-btn');
    expect(simButtons.length).toBe(3);

    simButtons[0].click();
    fixture.detectChanges();
    expect(service.orbitValidation().cosetIndex).toBe(4);
    expect(el.querySelector('.val-status-hero.is-invalid')).not.toBeNull();
    expect(el.querySelector('.btn-repair')).not.toBeNull();

    simButtons[1].click();
    fixture.detectChanges();
    expect(service.orbitValidation().cosetIndex).toBe(6);

    simButtons[2].click();
    fixture.detectChanges();
    expect(service.orbitValidation().cosetIndex).toBe(7);
    expect(el.querySelectorAll('.invariant-card.is-violated').length).toBe(3);

    el.querySelector<HTMLButtonElement>('.btn-repair')!.click();
    fixture.detectChanges();
    expect(service.orbitValidation().cosetIndex).toBe(0);
    expect(service.orbitValidation().isValidOrbit).toBe(true);
  });

  it('applies any clicked coset from the 12-coset quotient matrix directly', () => {
    const fixture = TestBed.createComponent(OrbitValidatorComponent);
    const service = TestBed.inject(CubeStateService);
    fixture.detectChanges();

    const tiles = fixture.nativeElement.querySelectorAll(
      '.coset-tile',
    ) as NodeListOf<HTMLButtonElement>;
    tiles[9].click();
    fixture.detectChanges();

    expect(service.orbitValidation().cosetIndex).toBe(9);
    expect(tiles[9].getAttribute('aria-pressed')).toBe('true');
    expect(tiles[9].getAttribute('aria-label')).toContain('#9');
  });
});
