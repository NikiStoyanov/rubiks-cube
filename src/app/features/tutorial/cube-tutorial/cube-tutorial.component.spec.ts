import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { CubeTutorialComponent } from './cube-tutorial.component';
import { CubeStateService } from '../../../core/services/cube-state.service';
import { LanguageService } from '../../../core/i18n/language.service';
import { RubikGroupAlgebra } from '../../../core/math/group-algebra';

describe('CubeTutorialComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [CubeTutorialComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('keeps the left cube state intact when switching cases and steps', () => {
    const fixture = TestBed.createComponent(CubeTutorialComponent);
    const component = fixture.componentInstance;
    const cubeStateService = TestBed.inject(CubeStateService);
    fixture.detectChanges();

    cubeStateService.applyAlgorithm("R U F' D2");
    const stateBefore = RubikGroupAlgebra.cloneState(cubeStateService.cubeState());
    const historyBefore = [...cubeStateService.moveHistory()];
    const setupSpy = vi.spyOn(cubeStateService, 'setupPracticePosition');

    expect(component.currentStep().id).toBe('white_daisy');
    expect(component.currentStep().cases.length).toBe(5);

    for (let i = 1; i < component.currentStep().cases.length; i++) {
      component.selectCase(i);
      expect(setupSpy).not.toHaveBeenCalled();
      expect(cubeStateService.cubeState()).toEqual(stateBefore);
    }

    component.nextStep();
    expect(component.currentStepIndex()).toBe(1);
    expect(component.isStepExpanded()).toBe(true);
    component.selectStep(3);
    expect(component.currentStepIndex()).toBe(3);
    component.prevStep();
    expect(component.currentStepIndex()).toBe(2);
    component.toggleStepAccordion(4);
    expect(component.currentStepIndex()).toBe(4);

    expect(setupSpy).not.toHaveBeenCalled();
    expect(cubeStateService.cubeState()).toEqual(stateBefore);
    expect(cubeStateService.moveHistory()).toEqual(historyBefore);

    component.setupPracticeCase();
    expect(setupSpy).toHaveBeenCalledTimes(1);
  }, 15000);

  it('renders accessible accordion with h1, aria-expanded, aria-controls, and collapses cleanly', () => {
    const fixture = TestBed.createComponent(CubeTutorialComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('h1').length).toBe(1);

    const headers = el.querySelectorAll<HTMLButtonElement>('.accordion-header');
    expect(headers.length).toBe(8);
    expect(headers[0].getAttribute('aria-expanded')).toBe('false');
    expect(el.querySelectorAll('.accordion-body').length).toBe(0);

    headers[0].click();
    fixture.detectChanges();
    expect(headers[0].getAttribute('aria-expanded')).toBe('true');
    expect(el.querySelector('#tutorial-step-panel-1')).not.toBeNull();

    headers[0].click();
    fixture.detectChanges();
    expect(component.isStepExpanded()).toBe(false);
    expect(el.querySelectorAll('.accordion-body').length).toBe(0);
  });

  it('supports front-face remapping, U-layer alignment, and accurate setup/execute across all 8 steps', () => {
    const fixture = TestBed.createComponent(CubeTutorialComponent);
    const component = fixture.componentInstance;
    const cubeStateService = TestBed.inject(CubeStateService);
    const lang = TestBed.inject(LanguageService);
    lang.setLanguage('en');
    fixture.detectChanges();

    const cameraSpy = vi.spyOn(cubeStateService, 'focusCameraFace');

    // Step 1 Daisy with Red front face
    component.toggleStepAccordion(0);
    component.selectFrontFace('R');
    fixture.detectChanges();
    expect(cameraSpy).toHaveBeenCalledWith('R');
    expect(component.activeAlgorithm()).toBe("F'");

    // Step 2 White Cross
    component.selectStep(1);
    component.alignTopLayerMove('U');
    expect(cubeStateService.lastMove()).toBe('U');
    component.alignTopLayerMove("U'");
    expect(RubikGroupAlgebra.isIdentity(cubeStateService.cubeState())).toBe(true);
    component.setupPracticeCase();
    component.onExecuteAlgorithm();
    expect(RubikGroupAlgebra.isIdentity(cubeStateService.cubeState())).toBe(true);

    // Step 3 First Layer Corners (cases 0..2 solve back to identity)
    component.selectFrontFace('F');
    component.selectStep(2);
    for (let idx = 0; idx < 3; idx++) {
      component.selectCase(idx);
      component.setupPracticeCase();
      component.onExecuteAlgorithm();
      expect(RubikGroupAlgebra.isIdentity(cubeStateService.cubeState())).toBe(true);
    }

    // Step 4 Second Layer Edges (mnemonic + setup/execute)
    component.selectStep(3);
    expect(component.currentMnemonic()?.title).toContain("Left Trigger [L' U' L]");
    component.selectCase(1);
    expect(component.currentMnemonic()?.title).toContain("Right Trigger [R U R']");
    component.setupPracticeCase();
    component.onExecuteAlgorithm();
    expect(RubikGroupAlgebra.isIdentity(cubeStateService.cubeState())).toBe(true);

    // Step 5 Yellow Cross (horizontal line case -> 1 execution to identity)
    component.selectStep(4);
    component.selectCase(2);
    component.setupPracticeCase();
    component.onExecuteAlgorithm();
    expect(RubikGroupAlgebra.isIdentity(cubeStateService.cubeState())).toBe(true);

    // Step 6 Yellow Face (1 corner Sune -> all top corners ori=0)
    component.selectStep(5);
    component.selectCase(1);
    component.setupPracticeCase();
    component.onExecuteAlgorithm();
    expect(
      cubeStateService
        .cubeState()
        .corners.slice(0, 4)
        .every((c) => c.orientation === 0),
    ).toBe(true);

    // Step 7 Position Yellow Corners (2 matching -> identity)
    component.selectStep(6);
    component.selectCase(1);
    component.setupPracticeCase();
    component.onExecuteAlgorithm();
    expect(RubikGroupAlgebra.isIdentity(cubeStateService.cubeState())).toBe(true);

    // Step 8 Final Edges (solved face at back -> identity)
    component.selectStep(7);
    component.selectCase(0);
    component.setupPracticeCase();
    component.onExecuteAlgorithm();
    expect(RubikGroupAlgebra.isIdentity(cubeStateService.cubeState())).toBe(true);
  });

  it('supports manual practice mode, hints, step forward/back, auto-play, and math note toggle', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(CubeTutorialComponent);
    const component = fixture.componentInstance;
    const cubeStateService = TestBed.inject(CubeStateService);
    vi.spyOn(cubeStateService, 'applyMove').mockImplementation((_m, cb) => cb?.());

    fixture.detectChanges();
    component.toggleStepAccordion(0);
    component.selectCase(2); // 'F R' (2 moves)
    fixture.detectChanges();

    // Guided player: next & prev
    component.executeNextMove();
    expect(component.currentMoveIndex()).toBe(1);
    component.executePrevMove();
    expect(component.currentMoveIndex()).toBe(0);

    // Auto-play through both moves
    component.setPlaybackSpeed(1.5);
    component.toggleAutoPlay();
    vi.advanceTimersByTime(1000);
    expect(component.isAutoPlaying()).toBe(false);
    expect(component.currentMoveIndex()).toBe(2);

    // Switch to manual practice mode
    component.selectCase(2);
    component.togglePracticeMode();
    expect(component.isPracticeMode()).toBe(true);
    expect(component.isNextExpectedMove('F')).toBe(true);

    component.toggleHint();
    expect(component.isNextExpectedMove('F')).toBe(false);
    component.toggleHint();

    // Wrong move shows warning feedback
    component.onManualMove('U');
    expect(component.practiceFeedback()?.success).toBe(false);

    // Correct moves complete the case and mark step completed
    component.onManualMove('F');
    expect(component.practiceFeedback()?.success).toBe(true);
    expect(component.currentMoveIndex()).toBe(1);

    component.onManualMove('R');
    expect(component.manualCompleted()).toBe(true);
    expect(component.completedSteps().has(0)).toBe(true);

    // Math note toggle
    component.toggleMathNote();
    expect(component.showMathNote()).toBe(true);
  });
});
