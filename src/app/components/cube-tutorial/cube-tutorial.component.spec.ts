import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { CubeTutorialComponent } from './cube-tutorial.component';
import { CubeStateService } from '../../services/cube-state.service';
import { RubikGroupAlgebra } from '../../math/group-algebra';

describe('CubeTutorialComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CubeTutorialComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('keeps the left cube state intact when switching cases in a tutorial step', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(CubeTutorialComponent);
    const component = fixture.componentInstance;
    const cubeStateService = TestBed.inject(CubeStateService);

    fixture.detectChanges();
    vi.advanceTimersByTime(200);

    // Simulate the user having a custom cube state on the left (e.g. scrambled)
    cubeStateService.applyAlgorithm("R U F' D2");
    const stateBefore = RubikGroupAlgebra.cloneState(cubeStateService.cubeState());
    const historyBefore = [...cubeStateService.moveHistory()];
    const lastMoveBefore = cubeStateService.lastMove();

    const setupSpy = vi.spyOn(cubeStateService, 'setupPracticePosition');

    // Switch through cases in Step 1
    component.selectCase(1);
    expect(component.selectedCaseIndex()).toBe(1);
    expect(component.currentMoveIndex()).toBe(0);
    expect(setupSpy).not.toHaveBeenCalled();
    expect(cubeStateService.cubeState()).toEqual(stateBefore);
    expect(cubeStateService.moveHistory()).toEqual(historyBefore);
    expect(cubeStateService.lastMove()).toBe(lastMoveBefore);

    component.selectCase(2);
    expect(component.selectedCaseIndex()).toBe(2);
    expect(setupSpy).not.toHaveBeenCalled();
    expect(cubeStateService.cubeState()).toEqual(stateBefore);
    expect(cubeStateService.moveHistory()).toEqual(historyBefore);
    expect(cubeStateService.lastMove()).toBe(lastMoveBefore);
  });

  it('starts on Step 1 Daisy with all 5 official cases and keeps cube untouched when switching them', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(CubeTutorialComponent);
    const component = fixture.componentInstance;
    const cubeStateService = TestBed.inject(CubeStateService);

    fixture.detectChanges();
    vi.advanceTimersByTime(200);

    expect(component.currentStep().id).toBe('white_daisy');
    expect(component.currentStep().cases.length).toBe(5);

    cubeStateService.applyAlgorithm("R U F' D2");
    const stateBefore = RubikGroupAlgebra.cloneState(cubeStateService.cubeState());
    const setupSpy = vi.spyOn(cubeStateService, 'setupPracticePosition');

    for (let i = 1; i < component.currentStep().cases.length; i++) {
      component.selectCase(i);
      expect(setupSpy).not.toHaveBeenCalled();
      expect(cubeStateService.cubeState()).toEqual(stateBefore);
    }

    component.jumpToStage('white_cross');
    expect(component.currentStep().id).toBe('white_cross');
  });

  it('does not alter cube state on 0-move case playback, but still loads on explicit setupPracticeCase()', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(CubeTutorialComponent);
    const component = fixture.componentInstance;
    const cubeStateService = TestBed.inject(CubeStateService);

    fixture.detectChanges();
    vi.advanceTimersByTime(200);

    // Go to align_yellow_edges which includes the 0-move 'all_aligned' case
    const alignIdx = component.steps.findIndex((s) => s.id === 'align_yellow_edges');
    expect(alignIdx).toBeGreaterThan(0);
    component.selectStep(alignIdx);
    cubeStateService.applyAlgorithm('R U2');
    const customState = RubikGroupAlgebra.cloneState(cubeStateService.cubeState());

    const allAlignedIdx = component.currentStep().cases.findIndex((c) => c.id === 'all_aligned');
    expect(allAlignedIdx).toBeGreaterThanOrEqual(0);

    component.selectCase(allAlignedIdx);
    expect(component.currentStepMoves().length).toBe(0);
    expect(cubeStateService.cubeState()).toEqual(customState);

    // Auto-play / full execute on 0-move case must not trigger setupPracticePosition or stick executing
    component.toggleAutoPlay();
    component.onExecuteAlgorithm();
    expect(component.isAutoPlaying()).toBe(false);
    expect(component.isStepExecuting()).toBe(false);
    expect(cubeStateService.cubeState()).toEqual(customState);

    // Explicit button click setupPracticeCase() loads the chosen case setup onto the 3D cube
    const setupSpy = vi.spyOn(cubeStateService, 'setupPracticePosition');
    component.selectCase(0);
    expect(setupSpy).not.toHaveBeenCalled();
    component.setupPracticeCase();
    expect(setupSpy).toHaveBeenCalledTimes(1);
  });

  it('renders lessons as an accordion menu allowing collapse and step switching', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(CubeTutorialComponent);
    const component = fixture.componentInstance;
    const cubeStateService = TestBed.inject(CubeStateService);

    fixture.detectChanges();
    vi.advanceTimersByTime(200);

    const el = fixture.nativeElement as HTMLElement;
    const headers = el.querySelectorAll('.accordion-header');
    expect(headers.length).toBe(component.steps.length);
    expect(el.querySelectorAll('.accordion-header .acc-goal-thumb svg').length).toBe(component.steps.length);
    expect(el.querySelectorAll('.accordion-body').length).toBe(1);
    expect(component.isStepExpanded()).toBe(true);

    // Custom cube state should stay untouched when toggling current accordion header closed & open
    cubeStateService.applyAlgorithm("R U'");
    const stateBefore = RubikGroupAlgebra.cloneState(cubeStateService.cubeState());
    const setupSpy = vi.spyOn(cubeStateService, 'setupPracticePosition');

    (headers[0] as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(component.isStepExpanded()).toBe(false);
    expect(el.querySelectorAll('.accordion-body').length).toBe(0);
    expect(setupSpy).not.toHaveBeenCalled();
    expect(cubeStateService.cubeState()).toEqual(stateBefore);

    (headers[0] as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(component.isStepExpanded()).toBe(true);
    expect(el.querySelectorAll('.accordion-body').length).toBe(1);
    expect(setupSpy).not.toHaveBeenCalled();
    expect(cubeStateService.cubeState()).toEqual(stateBefore);

    // Clicking another accordion header expands that step cleanly
    (headers[1] as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(component.currentStepIndex()).toBe(1);
    expect(component.currentStep().id).toBe('white_cross');
    expect(component.isStepExpanded()).toBe(true);
    expect(el.querySelectorAll('.accordion-body').length).toBe(1);
  });
});
