import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { SolveComponent } from './solve.component';
import { CubeStateService } from '../../core/services/cube-state.service';
import { TUTORIAL_STEPS } from '../tutorial/data/tutorial-steps.data';

describe('SolveComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SolveComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows already-solved state with Scramble button on solved cube and recomputes on scramble', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(SolveComponent);
    const cubeStateService = TestBed.inject(CubeStateService);
    fixture.detectChanges();
    vi.advanceTimersByTime(200);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('h1').length).toBe(1);
    expect(el.querySelector('.solve-already-done-card')).not.toBeNull();

    el.querySelector<HTMLButtonElement>('.btn-scramble-page')!.click();
    fixture.detectChanges();
    expect(cubeStateService.isSolved()).toBe(false);
    expect(fixture.componentInstance.isSolving()).toBe(true);

    vi.advanceTimersByTime(200);
    fixture.detectChanges();
    expect(fixture.componentInstance.isSolving()).toBe(false);
    expect(fixture.componentInstance.solveResult()?.stages.length).toBe(8);
  }, 15000);

  it('computes 8 stages, navigates stage tabs, steps forward/backward, and runs auto-play', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(SolveComponent);
    const component = fixture.componentInstance;
    const cubeStateService = TestBed.inject(CubeStateService);

    cubeStateService.applyAlgorithm("R U R' F2 D");
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(component.isSolving()).toBe(true);
    expect(el.querySelector('.solve-loader-card')).not.toBeNull();

    vi.advanceTimersByTime(200);
    fixture.detectChanges();

    expect(component.isSolving()).toBe(false);
    const sol = component.solveResult()!;
    expect(sol.stages.map((s) => s.stageId)).toEqual(TUTORIAL_STEPS.map((s) => s.id));
    expect(el.querySelector('[role="tablist"]')).not.toBeNull();
    expect(el.querySelector('[role="tabpanel"]')).not.toBeNull();
    expect(el.querySelector('[role="progressbar"]')).not.toBeNull();

    // Stage selection & stage guide toggle
    component.selectSolveStage(2);
    fixture.detectChanges();
    expect(component.activeSolveStageIndex()).toBe(2);
    component.toggleStageGuide();
    expect(component.showStageGuide()).toBe(false);

    // Step forward & backward
    component.stepForwardSolve();
    expect(component.currentSolveMoveIndex()).toBe(1);
    component.stepBackwardSolve();
    expect(component.currentSolveMoveIndex()).toBe(0);

    // Auto-play & pause
    vi.spyOn(cubeStateService, 'applyMove').mockImplementation((_m, cb) => cb?.());
    component.setSolvePlaybackSpeed(2);
    component.toggleSolveAutoPlay();
    expect(component.isSolveAutoPlaying()).toBe(true);
    vi.advanceTimersByTime(300);
    expect(component.currentSolveMoveIndex()).toBeGreaterThan(0);
    component.toggleSolveAutoPlay();
    expect(component.isSolveAutoPlaying()).toBe(false);

    // Invalid tampered state shows unsolvable error card
    cubeStateService.tamperState('twist');
    component.computeSolution();
    vi.advanceTimersByTime(200);
    fixture.detectChanges();
    expect(component.solveResult()?.isValid).toBe(false);
    expect(el.querySelector('.solve-error-card')).not.toBeNull();
  }, 15000);
});
