import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { SolveModalComponent } from './solve-modal.component';
import { CubeStateService } from '../../../services/cube-state.service';
import { TUTORIAL_STEPS } from '../../../math/group-algebra';

describe('SolveModalComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SolveModalComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('displays a loading indicator before resolving the 8-stage tutorial solution', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(SolveModalComponent);
    const component = fixture.componentInstance;
    const cubeStateService = TestBed.inject(CubeStateService);

    cubeStateService.applyAlgorithm("R U R' F2 D");
    fixture.componentRef.setInput('isOpen', true);
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(component.isSolving()).toBe(true);
    expect(component.solveResult()).toBeNull();
    expect(el.querySelector('.solve-loader-card')).not.toBeNull();

    vi.advanceTimersByTime(200);
    fixture.detectChanges();

    expect(component.isSolving()).toBe(false);
    expect(el.querySelector('.solve-loader-card')).toBeNull();
    const sol = component.solveResult();
    expect(sol).not.toBeNull();
    expect(sol?.stages.map((s) => s.stageId)).toEqual(TUTORIAL_STEPS.map((s) => s.id));
    expect(el.textContent).toContain('8');
  }, 15000);

  it('cancels pending computation cleanly if modal is closed while loading', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(SolveModalComponent);
    const component = fixture.componentInstance;
    const cubeStateService = TestBed.inject(CubeStateService);

    cubeStateService.applyAlgorithm("U R F'");
    fixture.componentRef.setInput('isOpen', true);
    fixture.detectChanges();
    expect(component.isSolving()).toBe(true);

    fixture.componentRef.setInput('isOpen', false);
    fixture.detectChanges();
    vi.advanceTimersByTime(200);

    expect(component.isSolving()).toBe(false);
    expect(component.solveResult()).toBeNull();
  });
});
