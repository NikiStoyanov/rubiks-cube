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
  }, 15000);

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
    expect(setupSpy).not.toHaveBeenCalled();
    expect(cubeStateService.cubeState()).toEqual(stateBefore);
  });

  it('keeps the cube state intact when switching tutorial steps via next, prev, select, accordion, or jumpToStage', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(CubeTutorialComponent);
    const component = fixture.componentInstance;
    const cubeStateService = TestBed.inject(CubeStateService);

    fixture.detectChanges();
    vi.advanceTimersByTime(200);

    // Scramble / customize the cube state
    cubeStateService.applyAlgorithm("R U F' D2");
    const stateBefore = RubikGroupAlgebra.cloneState(cubeStateService.cubeState());
    const historyBefore = [...cubeStateService.moveHistory()];
    const lastMoveBefore = cubeStateService.lastMove();

    const setupSpy = vi.spyOn(cubeStateService, 'setupPracticePosition');

    // Navigate forward via nextStep()
    component.selectedCaseIndex.set(1);
    component.currentMoveIndex.set(1);
    component.showMathNote.set(true);
    component.nextStep();
    expect(component.currentStepIndex()).toBe(1);
    expect(component.selectedCaseIndex()).toBe(0);
    expect(component.currentMoveIndex()).toBe(0);
    expect(component.showMathNote()).toBe(false);
    expect(component.isStepExpanded()).toBe(true);
    expect(setupSpy).not.toHaveBeenCalled();
    expect(cubeStateService.cubeState()).toEqual(stateBefore);
    expect(cubeStateService.moveHistory()).toEqual(historyBefore);
    expect(cubeStateService.lastMove()).toBe(lastMoveBefore);

    // Navigate directly via selectStep()
    component.selectStep(3);
    expect(component.currentStepIndex()).toBe(3);
    expect(setupSpy).not.toHaveBeenCalled();
    expect(cubeStateService.cubeState()).toEqual(stateBefore);
    expect(cubeStateService.moveHistory()).toEqual(historyBefore);
    expect(cubeStateService.lastMove()).toBe(lastMoveBefore);

    // Navigate backward via prevStep()
    component.prevStep();
    expect(component.currentStepIndex()).toBe(2);
    expect(setupSpy).not.toHaveBeenCalled();
    expect(cubeStateService.cubeState()).toEqual(stateBefore);
    expect(cubeStateService.moveHistory()).toEqual(historyBefore);
    expect(cubeStateService.lastMove()).toBe(lastMoveBefore);

    // Switch via accordion and jumpToStage()
    component.toggleStepAccordion(4);
    expect(component.currentStepIndex()).toBe(4);
    component.jumpToStage('orient_yellow_corners_solved');
    expect(component.currentStep().id).toBe('orient_yellow_corners_solved');
    expect(setupSpy).not.toHaveBeenCalled();
    expect(cubeStateService.cubeState()).toEqual(stateBefore);
    expect(cubeStateService.moveHistory()).toEqual(historyBefore);
    expect(cubeStateService.lastMove()).toBe(lastMoveBefore);

    // Explicit setupPracticeCase() still loads the practice position when requested
    component.setupPracticeCase();
    expect(setupSpy).toHaveBeenCalledTimes(1);
  });

  it('does not alter cube state on 0-move case playback, but still loads on explicit setupPracticeCase()', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(CubeTutorialComponent);
    const component = fixture.componentInstance;
    const cubeStateService = TestBed.inject(CubeStateService);

    fixture.detectChanges();
    vi.advanceTimersByTime(200);

    // Test 0-move playback behavior using a synthetic 0-move case attached to yellow_face during test
    const stepIdx = component.steps.findIndex((s) => s.id === 'yellow_face');
    expect(stepIdx).toBeGreaterThan(0);
    const originalCases = component.steps[stepIdx].cases;
    component.steps[stepIdx].cases = [
      ...originalCases,
      {
        id: 'test_zero_move',
        name: 'Already Solved Face',
        nameBg: 'Готово жълто лице',
        when: 'Already yellow',
        whenBg: 'Вече жълто',
        description: 'Already done',
        descriptionBg: 'Готово',
        algorithm: '',
        setupMoves: '',
      },
    ];
    try {
      component.selectStep(stepIdx);
      cubeStateService.applyAlgorithm('R U2');
      const customState = RubikGroupAlgebra.cloneState(cubeStateService.cubeState());

      const zeroMoveIdx = component.currentStep().cases.findIndex((c) => c.id === 'test_zero_move');
      expect(zeroMoveIdx).toBeGreaterThanOrEqual(0);

      component.selectCase(zeroMoveIdx);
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
    } finally {
      component.steps[stepIdx].cases = originalCases;
    }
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
    expect(el.querySelectorAll('.accordion-header .acc-goal-thumb .visual-wrap svg').length).toBe(
      component.steps.length,
    );
    expect(
      el.querySelectorAll('.accordion-header .acc-goal-thumb .visual-wrap.size-xs').length,
    ).toBe(0);
    expect(el.querySelectorAll('.accordion-body').length).toBe(0);
    expect(component.isStepExpanded()).toBe(false);

    // Custom cube state should stay untouched when toggling accordion headers open & closed
    cubeStateService.applyAlgorithm("R U'");
    const stateBefore = RubikGroupAlgebra.cloneState(cubeStateService.cubeState());
    const setupSpy = vi.spyOn(cubeStateService, 'setupPracticePosition');

    (headers[0] as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(component.isStepExpanded()).toBe(true);
    expect(el.querySelectorAll('.accordion-body').length).toBe(1);
    expect(el.querySelector('.goal-box-visual .visual-wrap.size-lg svg')).toBeTruthy();
    expect(setupSpy).not.toHaveBeenCalled();
    expect(cubeStateService.cubeState()).toEqual(stateBefore);

    (headers[0] as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(component.isStepExpanded()).toBe(false);
    expect(el.querySelectorAll('.accordion-body').length).toBe(0);
    expect(setupSpy).not.toHaveBeenCalled();
    expect(cubeStateService.cubeState()).toEqual(stateBefore);

    // Clicking another accordion header expands that step cleanly without altering cube state
    (headers[1] as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(component.currentStepIndex()).toBe(1);
    expect(component.currentStep().id).toBe('white_cross');
    expect(component.isStepExpanded()).toBe(true);
    expect(el.querySelectorAll('.accordion-body').length).toBe(1);
    expect(setupSpy).not.toHaveBeenCalled();
    expect(cubeStateService.cubeState()).toEqual(stateBefore);
  });

  it('applies the 5-column single-row modifier only when a step has 5 cases (white daisy)', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(CubeTutorialComponent);
    const component = fixture.componentInstance;

    fixture.detectChanges();
    vi.advanceTimersByTime(200);

    component.toggleStepAccordion(0);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const grid = el.querySelector('.cases-compare-grid');
    expect(component.currentStep().id).toBe('white_daisy');
    expect(el.querySelector('.orientation-card')).toBeNull();
    expect(el.querySelector('.detailed-guide-card')).toBeNull();
    expect(grid?.classList.contains('five-cases')).toBe(true);
    expect(el.querySelectorAll('.cases-compare-grid .case-compare-card').length).toBe(5);
    expect(el.querySelectorAll('.cases-compare-grid .view-caption').length).toBe(0);

    // Next step (white_cross) uses the single Daisy-drop case with U-layer alignment + .front-face-bar
    component.nextStep();
    fixture.detectChanges();

    const nextGrid = el.querySelector('.cases-compare-grid');
    expect(component.currentStep().id).toBe('white_cross');
    expect(el.querySelector('.orientation-card')).toBeNull();
    expect(el.querySelector('.detailed-guide-card')).toBeNull();
    expect(el.querySelector('.front-face-bar')).toBeTruthy();
    expect(el.querySelectorAll('.top-turn-btn').length).toBe(2);
    expect(nextGrid?.classList.contains('one-case')).toBe(true);
    expect(nextGrid?.classList.contains('three-cases')).toBe(false);
    expect(nextGrid?.classList.contains('five-cases')).toBe(false);
    expect(el.querySelectorAll('.cases-compare-grid .case-compare-card').length).toBe(1);
    expect(el.querySelectorAll('.cases-compare-grid .view-caption').length).toBe(0);

    // Step 3 (first_layer_corners) uses the 4 official corner cases (.four-cases), .front-face-bar, and U/U' align buttons
    component.nextStep();
    fixture.detectChanges();
    const step3Grid = el.querySelector('.cases-compare-grid');
    expect(component.currentStep().id).toBe('first_layer_corners');
    expect(el.querySelector('.orientation-card')).toBeNull();
    expect(el.querySelector('.detailed-guide-card')).toBeNull();
    expect(el.querySelector('.front-face-bar')).toBeTruthy();
    expect(el.querySelectorAll('.top-turn-btn').length).toBe(2);
    expect(step3Grid?.classList.contains('four-cases')).toBe(true);
    expect(el.querySelectorAll('.cases-compare-grid .case-compare-card').length).toBe(4);
    expect(el.querySelectorAll('.cases-compare-grid .view-caption').length).toBe(0);

    // Step 4 (second_layer_edges) uses compact single-row cases with Front-face selector & U/U' align controls
    component.nextStep();
    fixture.detectChanges();
    expect(component.currentStep().id).toBe('second_layer_edges');
    expect(el.querySelector('.orientation-card')).toBeNull();
    expect(el.querySelector('.detailed-guide-card')).toBeNull();
    expect(el.querySelector('.front-face-bar')).toBeTruthy();
    expect(el.querySelectorAll('.top-turn-btn').length).toBe(2);
    expect(el.querySelector('.cases-compare-grid.three-cases.compact')).toBeTruthy();

    // Step 5 (yellow_cross) uses compact single-row cases with Front-face selector & U/U' align controls
    component.nextStep();
    fixture.detectChanges();
    expect(component.currentStep().id).toBe('yellow_cross');
    expect(el.querySelector('.orientation-card')).toBeNull();
    expect(el.querySelector('.detailed-guide-card')).toBeNull();
    expect(el.querySelector('.front-face-bar')).toBeTruthy();
    expect(el.querySelectorAll('.top-turn-btn').length).toBe(2);
    expect(el.querySelector('.cases-compare-grid.three-cases.compact')).toBeTruthy();

    // Step 6 (yellow_face) uses compact single-row cases with Front-face selector & U/U' align controls
    component.nextStep();
    fixture.detectChanges();
    expect(component.currentStep().id).toBe('yellow_face');
    expect(el.querySelector('.orientation-card')).toBeNull();
    expect(el.querySelector('.detailed-guide-card')).toBeNull();
    expect(el.querySelector('.front-face-bar')).toBeTruthy();
    expect(el.querySelectorAll('.top-turn-btn').length).toBe(2);
    expect(el.querySelector('.cases-compare-grid.three-cases.compact')).toBeTruthy();

    // Step 7 (position_yellow_corners) uses compact cases with Front-face selector & U/U' align controls
    component.nextStep();
    fixture.detectChanges();
    expect(component.currentStep().id).toBe('position_yellow_corners');
    expect(el.querySelector('.orientation-card')).toBeNull();
    expect(el.querySelector('.detailed-guide-card')).toBeNull();
    expect(el.querySelector('.front-face-bar')).toBeTruthy();
    expect(el.querySelectorAll('.top-turn-btn').length).toBe(2);
    expect(el.querySelector('.cases-compare-grid.compact')).toBeTruthy();

    // Step 8 (orient_yellow_corners_solved) uses compact cases with Front-face selector (no U/U' align buttons)
    component.nextStep();
    fixture.detectChanges();
    expect(component.currentStep().id).toBe('orient_yellow_corners_solved');
    expect(el.querySelector('.orientation-card')).toBeNull();
    expect(el.querySelector('.detailed-guide-card')).toBeNull();
    expect(el.querySelector('.front-face-bar')).toBeTruthy();
    expect(el.querySelectorAll('.top-turn-btn').length).toBe(0);
    expect(el.querySelector('.cases-compare-grid.compact')).toBeTruthy();
  });

  it('lets the user choose a front face on Daisy and remaps case algorithms, camera focus, and execution', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(CubeTutorialComponent);
    const component = fixture.componentInstance;
    const cubeStateService = TestBed.inject(CubeStateService);

    fixture.detectChanges();
    vi.advanceTimersByTime(200);

    component.toggleStepAccordion(0);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const faceButtons = el.querySelectorAll('.front-face-btn');
    expect(faceButtons.length).toBe(4);
    expect(component.selectedFrontFace()).toBe('F');

    const cameraSpy = vi.spyOn(cubeStateService, 'focusCameraFace');
    const stateBefore = RubikGroupAlgebra.cloneState(cubeStateService.cubeState());

    // Select Red (R) as Front face -> case pills & active algorithm rotate clockwise around U
    (faceButtons[1] as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(component.selectedFrontFace()).toBe('R');
    expect(cameraSpy).toHaveBeenCalledWith('R');
    expect(cubeStateService.cubeState()).toEqual(stateBefore);

    const algoPillsText = Array.from(el.querySelectorAll('.case-algo-pill')).map((node) =>
      node.textContent?.trim(),
    );
    expect(algoPillsText).toEqual(["F'", 'B', 'R B', "R' B", 'R2']);
    expect(component.activeAlgorithm()).toBe("F'");

    // Selecting Case 5 (Bottom underneath -> R2) and executing applies R2 onto the 3D cube
    component.selectCase(4);
    fixture.detectChanges();
    expect(component.activeAlgorithm()).toBe('R2');
    expect(component.currentStepMoves()).toEqual(['R2']);

    component.onExecuteAlgorithm();
    expect(cubeStateService.lastMove()).toBe('R2');
    expect(cubeStateService.cubeState()).toEqual(
      RubikGroupAlgebra.applyAlgorithm(stateBefore, ['R2']),
    );

    // Select Blue (B) -> L', R, F R, F' R, F2 map to R', L, B L, B' L, B2
    component.selectFrontFace('B');
    fixture.detectChanges();
    expect(component.currentStepMoves()).toEqual(['B2']);

    // Select Orange (L) -> B', F, L F, L' F, L2
    component.selectFrontFace('L');
    fixture.detectChanges();
    expect(component.currentStepMoves()).toEqual(['L2']);
  });

  it('supports U-layer alignment, front-face selection, and exact 180° drop execution on White Cross', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(CubeTutorialComponent);
    const component = fixture.componentInstance;
    const cubeStateService = TestBed.inject(CubeStateService);

    fixture.detectChanges();
    vi.advanceTimersByTime(200);

    component.selectStep(1);
    fixture.detectChanges();
    expect(component.currentStep().id).toBe('white_cross');
    expect(component.currentStep().cases.map((c) => c.id)).toEqual(['daisy']);

    const el = fixture.nativeElement as HTMLElement;
    const cameraSpy = vi.spyOn(cubeStateService, 'focusCameraFace');

    // Default F case pill: F2
    expect(
      Array.from(el.querySelectorAll('.case-algo-pill')).map((n) => n.textContent?.trim()),
    ).toEqual(['F2']);

    // Top-layer quick buttons rotate U / U' directly to align Daisy petals
    const turnButtons = el.querySelectorAll('.top-turn-btn');
    expect(turnButtons.length).toBe(2);
    (turnButtons[0] as HTMLButtonElement).click();
    expect(cubeStateService.lastMove()).toBe('U');
    expect(cubeStateService.cubeState()).toEqual(
      RubikGroupAlgebra.applyAlgorithm(RubikGroupAlgebra.createIdentityState(), ['U']),
    );
    (turnButtons[1] as HTMLButtonElement).click();
    expect(cubeStateService.lastMove()).toBe('e (Identity)');
    expect(RubikGroupAlgebra.isIdentity(cubeStateService.cubeState())).toBe(true);
    (turnButtons[1] as HTMLButtonElement).click();
    expect(cubeStateService.lastMove()).toBe("U'");
    expect(cubeStateService.cubeState()).toEqual(
      RubikGroupAlgebra.applyAlgorithm(RubikGroupAlgebra.createIdentityState(), ["U'"]),
    );
    (turnButtons[0] as HTMLButtonElement).click();
    expect(RubikGroupAlgebra.isIdentity(cubeStateService.cubeState())).toBe(true);

    // Switch Front face to Red (R): drops petal using R2
    component.selectFrontFace('R');
    fixture.detectChanges();
    expect(cameraSpy).toHaveBeenCalledWith('R');
    expect(
      Array.from(el.querySelectorAll('.case-algo-pill')).map((n) => n.textContent?.trim()),
    ).toEqual(['R2']);
    expect(component.activeAlgorithm()).toBe('R2');

    component.setupPracticeCase();
    expect(RubikGroupAlgebra.isIdentity(cubeStateService.cubeState())).toBe(false);

    component.onExecuteAlgorithm();
    expect(RubikGroupAlgebra.isIdentity(cubeStateService.cubeState())).toBe(true);
  });

  it('uses the 4 official Rubik corner cases with front-face remapping and intact white cross on first_layer_corners', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(CubeTutorialComponent);
    const component = fixture.componentInstance;
    const cubeStateService = TestBed.inject(CubeStateService);

    fixture.detectChanges();
    vi.advanceTimersByTime(200);

    component.selectStep(2);
    fixture.detectChanges();
    expect(component.currentStep().id).toBe('first_layer_corners');
    expect(component.currentStep().cases.map((c) => c.id)).toEqual([
      'white_top_left',
      'white_right',
      'white_up',
      'white_bottom',
    ]);

    const el = fixture.nativeElement as HTMLElement;
    expect(
      Array.from(el.querySelectorAll('.case-algo-pill')).map((n) => n.textContent?.trim()),
    ).toEqual(["L' U' L", "R U R'", "R U2 R' U' R U R'", "R U R'"]);

    // Cases 1..3 setup + execute return cleanly to solved identity
    for (let idx = 0; idx < 3; idx++) {
      component.selectCase(idx);
      component.setupPracticeCase();
      expect(RubikGroupAlgebra.isIdentity(cubeStateService.cubeState())).toBe(false);
      component.onExecuteAlgorithm();
      expect(RubikGroupAlgebra.isIdentity(cubeStateService.cubeState())).toBe(true);
    }

    // With Red (R) as Front face: Left Trigger maps to F' U' F and Right Trigger maps to B U B'
    component.selectFrontFace('R');
    fixture.detectChanges();
    expect(
      Array.from(el.querySelectorAll('.case-algo-pill')).map((n) => n.textContent?.trim()),
    ).toEqual(["F' U' F", "B U B'", "B U2 B' U' B U B'", "B U B'"]);

    // Case 4 (white_bottom) with Red front: lifts bottom-right twisted DBR corner into top layer while keeping D cross edges (8..11) intact
    component.selectCase(3);
    component.setupPracticeCase();
    component.onExecuteAlgorithm();
    const afterEject = cubeStateService.cubeState();
    for (const edgeId of [8, 9, 10, 11]) {
      expect(afterEject.edges[edgeId].pos).toBe(edgeId);
      expect(afterEject.edges[edgeId].orientation).toBe(0);
    }
    // DBR (corner 6) was lifted to top layer (positions 0..3)
    expect(afterEject.corners[6].pos).toBeLessThan(4);
  });

  it('places goal-box above cases-box and hides success messages during automatic move playback', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(CubeTutorialComponent);
    const component = fixture.componentInstance;
    const cubeStateService = TestBed.inject(CubeStateService);

    fixture.detectChanges();
    vi.advanceTimersByTime(200);

    component.toggleStepAccordion(0);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const goalBox = el.querySelector('.goal-box');
    const casesBox = el.querySelector('.cases-box');
    expect(goalBox).toBeTruthy();
    expect(el.querySelector('.goal-box-visual .visual-wrap.size-lg')).toBeTruthy();
    expect(casesBox).toBeTruthy();
    expect(
      goalBox!.compareDocumentPosition(casesBox!) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    // Simulate automatic move execution (next move, auto-play, full algorithm)
    const applyMoveSpy = vi
      .spyOn(cubeStateService, 'applyMove')
      .mockImplementation((_m, cb) => cb?.());
    const applyAlgoSpy = vi
      .spyOn(cubeStateService, 'applyAlgorithm')
      .mockImplementation((params) => {
        if (typeof params !== 'string') params.onComplete?.();
      });

    component.executeNextMove();
    fixture.detectChanges();
    expect(component.practiceFeedback()).toBeNull();
    expect(el.querySelector('.step-solved-card')).toBeNull();
    expect(el.querySelector('.feedback-banner')).toBeNull();
    expect(el.querySelector('.success-banner')).toBeNull();

    component.selectCase(2);
    component.toggleAutoPlay();
    vi.advanceTimersByTime(600);
    fixture.detectChanges();
    expect(component.isAutoPlaying()).toBe(false);
    expect(component.currentMoveIndex()).toBe(2);
    expect(component.practiceFeedback()).toBeNull();
    expect(el.querySelector('.step-solved-card')).toBeNull();
    expect(el.querySelector('.feedback-banner')).toBeNull();
    expect(el.querySelector('.success-banner')).toBeNull();

    component.selectCase(1);
    component.onExecuteAlgorithm();
    fixture.detectChanges();
    expect(component.practiceFeedback()).toBeNull();
    expect(el.querySelector('.step-solved-card')).toBeNull();
    expect(el.querySelector('.feedback-banner')).toBeNull();
    expect(el.querySelector('.success-banner')).toBeNull();

    expect(applyMoveSpy).toHaveBeenCalled();
    expect(applyAlgoSpy).toHaveBeenCalled();
  });

  it('configures Step 4 (second_layer_edges) with Move Left, Move Right, Solving Note, Front-face remapping, and exact inverse execution', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(CubeTutorialComponent);
    const component = fixture.componentInstance;
    const cubeStateService = TestBed.inject(CubeStateService);

    fixture.detectChanges();
    vi.advanceTimersByTime(200);

    component.selectStep(3);
    fixture.detectChanges();
    expect(component.currentStep().id).toBe('second_layer_edges');
    expect(component.currentStep().detailedGuide).toBeUndefined();
    expect(component.currentStep().detailedGuideBg).toBeUndefined();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.cases-compare-grid.three-cases.compact')).toBeTruthy();
    expect(el.querySelectorAll('.case-compare-card').length).toBe(3);
    expect(el.querySelector('.front-face-bar')).toBeTruthy();
    expect(el.querySelectorAll('.top-turn-btn').length).toBe(2);

    const pills = Array.from(el.querySelectorAll('.case-algo-pill')).map((n) =>
      n.textContent?.trim(),
    );
    expect(pills).toEqual(["U' L' U' L U F U F'", "U R U R' U' F' U' F", "U R U R' U' F' U' F"]);

    // All 3 cases have exact inverses restoring solved state when set up and executed
    for (let idx = 0; idx < 3; idx++) {
      component.selectCase(idx);
      component.setupPracticeCase();
      expect(RubikGroupAlgebra.isIdentity(cubeStateService.cubeState())).toBe(false);
      // Setup keeps the entire white first layer (D corners 4..7 and D edges 8..11) solved
      const setupState = cubeStateService.cubeState();
      for (const cId of [4, 5, 6, 7]) {
        expect(setupState.corners[cId].pos).toBe(cId);
        expect(setupState.corners[cId].orientation).toBe(0);
      }
      for (const eId of [8, 9, 10, 11]) {
        expect(setupState.edges[eId].pos).toBe(eId);
        expect(setupState.edges[eId].orientation).toBe(0);
      }
      component.onExecuteAlgorithm();
      expect(RubikGroupAlgebra.isIdentity(cubeStateService.cubeState())).toBe(true);
    }

    // With Red (R) as Front face: Move Left maps to U' F' U' F U R U R' and Move Right maps to U B U B' U' R' U' R
    component.selectFrontFace('R');
    fixture.detectChanges();
    expect(
      Array.from(el.querySelectorAll('.case-algo-pill')).map((n) => n.textContent?.trim()),
    ).toEqual(["U' F' U' F U R U R'", "U B U B' U' R' U' R", "U B U B' U' R' U' R"]);

    // Front-face remapped setup + execute also restores solved state cleanly
    for (let idx = 0; idx < 2; idx++) {
      component.selectCase(idx);
      component.setupPracticeCase();
      expect(RubikGroupAlgebra.isIdentity(cubeStateService.cubeState())).toBe(false);
      component.onExecuteAlgorithm();
      expect(RubikGroupAlgebra.isIdentity(cubeStateService.cubeState())).toBe(true);
    }
  });

  it('configures Step 5 (yellow_cross) progression Dot → 9&12 L-Shape → Horizontal Line → Cross with F2L invariance and front-face remapping', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(CubeTutorialComponent);
    const component = fixture.componentInstance;
    const cubeStateService = TestBed.inject(CubeStateService);

    fixture.detectChanges();
    vi.advanceTimersByTime(200);

    component.selectStep(4);
    fixture.detectChanges();
    expect(component.currentStep().id).toBe('yellow_cross');
    expect(component.currentStep().detailedGuide).toBeUndefined();
    expect(component.currentStep().cases.map((c) => c.id)).toEqual([
      'dot',
      'l_shape',
      'horizontal_line',
    ]);

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.cases-compare-grid.three-cases.compact')).toBeTruthy();
    expect(el.querySelectorAll('.case-compare-card').length).toBe(3);
    expect(el.querySelector('.front-face-bar')).toBeTruthy();
    expect(el.querySelectorAll('.top-turn-btn').length).toBe(2);

    const pills = Array.from(el.querySelectorAll('.case-algo-pill')).map((n) =>
      n.textContent?.trim(),
    );
    expect(pills).toEqual(["F R U R' U' F'", "F R U R' U' F'", "F R U R' U' F'"]);

    const getTopEdgeOriByPos = (pos: number) =>
      cubeStateService.cubeState().edges.find((e) => e.pos === pos)?.orientation;

    // Case 1 (dot): 0 yellow edges up, F2L intact; progress Dot → (algo) → L → (U2) → 9&12 L → (algo) → Line → (algo) → Cross
    component.selectCase(0);
    component.setupPracticeCase();
    for (const pos of [0, 1, 2, 3]) {
      expect(getTopEdgeOriByPos(pos)).toBe(1);
    }
    const dotState = cubeStateService.cubeState();
    for (const id of [4, 5, 6, 7]) {
      expect(dotState.corners[id].pos).toBe(id);
      expect(dotState.corners[id].orientation).toBe(0);
      expect(dotState.edges[id].pos).toBe(id);
      expect(dotState.edges[id].orientation).toBe(0);
    }
    for (const id of [8, 9, 10, 11]) {
      expect(dotState.edges[id].pos).toBe(id);
      expect(dotState.edges[id].orientation).toBe(0);
    }
    component.onExecuteAlgorithm();
    component.alignTopLayerMove('U');
    component.alignTopLayerMove('U');
    expect(getTopEdgeOriByPos(2)).toBe(0); // UB
    expect(getTopEdgeOriByPos(3)).toBe(0); // UL
    component.onExecuteAlgorithm();
    expect(getTopEdgeOriByPos(1)).toBe(0); // UR
    expect(getTopEdgeOriByPos(3)).toBe(0); // UL
    component.onExecuteAlgorithm();
    expect(RubikGroupAlgebra.isIdentity(cubeStateService.cubeState())).toBe(true);

    // Case 2 (l_shape): sets UB (2) & UL (3) facing up, solves Cross in 2 executions
    component.selectCase(1);
    component.setupPracticeCase();
    expect(getTopEdgeOriByPos(2)).toBe(0);
    expect(getTopEdgeOriByPos(3)).toBe(0);
    expect(getTopEdgeOriByPos(0)).toBe(1);
    expect(getTopEdgeOriByPos(1)).toBe(1);
    component.onExecuteAlgorithm();
    expect(getTopEdgeOriByPos(1)).toBe(0);
    expect(getTopEdgeOriByPos(3)).toBe(0);
    component.onExecuteAlgorithm();
    expect(RubikGroupAlgebra.isIdentity(cubeStateService.cubeState())).toBe(true);

    // Case 3 (horizontal_line): sets UL (3) & UR (1) facing up, solves Cross in 1 execution
    component.selectCase(2);
    component.setupPracticeCase();
    expect(getTopEdgeOriByPos(1)).toBe(0);
    expect(getTopEdgeOriByPos(3)).toBe(0);
    expect(getTopEdgeOriByPos(0)).toBe(1);
    expect(getTopEdgeOriByPos(2)).toBe(1);
    component.onExecuteAlgorithm();
    expect(RubikGroupAlgebra.isIdentity(cubeStateService.cubeState())).toBe(true);

    // Front face Red (R) remaps F R U R' U' F' → R B U B' U' R' and mnemonic + setup/execute still solve
    component.selectFrontFace('R');
    fixture.detectChanges();
    expect(
      Array.from(el.querySelectorAll('.case-algo-pill')).map((n) => n.textContent?.trim()),
    ).toEqual(["R B U B' U' R'", "R B U B' U' R'", "R B U B' U' R'"]);
    expect(component.currentMnemonic()?.titleEn).toContain("B U B'");

    component.setupPracticeCase();
    expect(RubikGroupAlgebra.isIdentity(cubeStateService.cubeState())).toBe(false);
    component.onExecuteAlgorithm();
    expect(RubikGroupAlgebra.isIdentity(cubeStateService.cubeState())).toBe(true);
  });

  it('configures Step 6 (yellow_face) with 0, 1, 2 corner cases, Sune solving, Cross/F2L invariance, and front-face remapping', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(CubeTutorialComponent);
    const component = fixture.componentInstance;
    const cubeStateService = TestBed.inject(CubeStateService);

    fixture.detectChanges();
    vi.advanceTimersByTime(200);

    component.selectStep(5);
    fixture.detectChanges();
    expect(component.currentStep().id).toBe('yellow_face');
    expect(component.currentStep().detailedGuide).toBeUndefined();
    expect(component.currentStep().cases.map((c) => c.id)).toEqual([
      'no_corners_yellow',
      'one_corner_yellow',
      'two_corners_yellow',
    ]);

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.cases-compare-grid.three-cases.compact')).toBeTruthy();
    expect(el.querySelectorAll('.case-compare-card').length).toBe(3);
    expect(el.querySelector('.front-face-bar')).toBeTruthy();
    expect(el.querySelectorAll('.top-turn-btn').length).toBe(2);

    const pills = Array.from(el.querySelectorAll('.case-algo-pill')).map((n) =>
      n.textContent?.trim(),
    );
    expect(pills).toEqual(["R U R' U R U2 R'", "R U R' U R U2 R'", "R U R' U R U2 R'"]);

    const getTopCornerOriByPos = (pos: number) =>
      cubeStateService.cubeState().corners.find((c) => c.pos === pos)?.orientation;
    const assertCrossAndF2LIntact = () => {
      const st = cubeStateService.cubeState();
      for (const id of [0, 1, 2, 3]) {
        expect(st.edges[id].pos).toBeLessThan(4);
        expect(st.edges[id].orientation).toBe(0);
      }
      for (const id of [4, 5, 6, 7]) {
        expect(st.corners[id].pos).toBe(id);
        expect(st.corners[id].orientation).toBe(0);
        expect(st.edges[id].pos).toBe(id);
        expect(st.edges[id].orientation).toBe(0);
      }
      for (const id of [8, 9, 10, 11]) {
        expect(st.edges[id].pos).toBe(id);
        expect(st.edges[id].orientation).toBe(0);
      }
    };

    // Case 1 (no_corners_yellow): 0 yellow corners on U, UFL ori === 1 (Left), solves in 2 Sunes
    component.selectCase(0);
    component.setupPracticeCase();
    expect([0, 1, 2, 3].map(getTopCornerOriByPos)).toEqual([1, 2, 1, 2]);
    assertCrossAndF2LIntact();
    component.onExecuteAlgorithm();
    expect([0, 1, 2, 3].map(getTopCornerOriByPos)).toEqual([0, 1, 1, 1]);
    component.onExecuteAlgorithm();
    expect([0, 1, 2, 3].map(getTopCornerOriByPos)).toEqual([0, 0, 0, 0]);
    assertCrossAndF2LIntact();

    // Case 2 (one_corner_yellow): UFL ori === 0, solves in 1 Sune
    component.selectCase(1);
    component.setupPracticeCase();
    expect([0, 1, 2, 3].map(getTopCornerOriByPos)).toEqual([0, 1, 1, 1]);
    assertCrossAndF2LIntact();
    component.onExecuteAlgorithm();
    expect([0, 1, 2, 3].map(getTopCornerOriByPos)).toEqual([0, 0, 0, 0]);
    assertCrossAndF2LIntact();

    // Case 3 (two_corners_yellow): UFL ori === 2 (front top-left), 2 corners up (UFR & UBL)
    component.selectCase(2);
    component.setupPracticeCase();
    expect([0, 1, 2, 3].map(getTopCornerOriByPos)).toEqual([2, 0, 1, 0]);
    assertCrossAndF2LIntact();
    component.onExecuteAlgorithm();
    expect([0, 1, 2, 3].map(getTopCornerOriByPos)).toEqual([0, 2, 2, 2]);
    component.onExecuteAlgorithm();
    component.alignTopLayerMove('U');
    component.alignTopLayerMove('U');
    expect([0, 1, 2, 3].map(getTopCornerOriByPos)).toEqual([0, 1, 1, 1]);
    component.onExecuteAlgorithm();
    expect([0, 1, 2, 3].map(getTopCornerOriByPos)).toEqual([0, 0, 0, 0]);
    assertCrossAndF2LIntact();

    // Front face Red (R): remaps Sune → B U B' U B U2 B' and mnemonic + setup/execute solve
    component.selectFrontFace('R');
    fixture.detectChanges();
    expect(
      Array.from(el.querySelectorAll('.case-algo-pill')).map((n) => n.textContent?.trim()),
    ).toEqual(["B U B' U B U2 B'", "B U B' U B U2 B'", "B U B' U B U2 B'"]);
    expect(component.currentMnemonic()?.titleEn).toContain("Right Trigger [B U B']");

    component.selectCase(1);
    component.setupPracticeCase();
    expect(RubikGroupAlgebra.isIdentity(cubeStateService.cubeState())).toBe(false);
    component.onExecuteAlgorithm();
    expect([0, 1, 2, 3].map(getTopCornerOriByPos)).toEqual([0, 0, 0, 0]);
    assertCrossAndF2LIntact();
  });

  it('configures Step 7 (position_yellow_corners) with 0 and 2 matching corner cases, Niklas*+Sune solving, and front-face remapping', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(CubeTutorialComponent);
    const component = fixture.componentInstance;
    const cubeStateService = TestBed.inject(CubeStateService);

    fixture.detectChanges();
    vi.advanceTimersByTime(200);

    component.selectStep(6);
    fixture.detectChanges();
    expect(component.currentStep().id).toBe('position_yellow_corners');
    expect(component.currentStep().detailedGuide).toBeUndefined();
    expect(component.currentStep().cases.map((c) => c.id)).toEqual([
      'no_matching_corners',
      'two_matching_corners',
    ]);

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.cases-compare-grid.compact')).toBeTruthy();
    expect(el.querySelectorAll('.case-compare-card').length).toBe(2);
    expect(el.querySelector('.front-face-bar')).toBeTruthy();
    expect(el.querySelectorAll('.top-turn-btn').length).toBe(2);

    const pills = Array.from(el.querySelectorAll('.case-algo-pill')).map((n) =>
      n.textContent?.trim(),
    );
    expect(pills).toEqual([
      "L' U R U' L U R' R U R' U R U2 R'",
      "L' U R U' L U R' R U R' U R U2 R'",
    ]);

    const assertYellowFaceAndF2LIntact = () => {
      const st = cubeStateService.cubeState();
      for (const id of [0, 1, 2, 3]) {
        expect(st.corners[id].pos).toBeLessThan(4);
        expect(st.corners[id].orientation).toBe(0);
        expect(st.edges[id].pos).toBeLessThan(4);
        expect(st.edges[id].orientation).toBe(0);
      }
      for (const id of [4, 5, 6, 7]) {
        expect(st.corners[id].pos).toBe(id);
        expect(st.corners[id].orientation).toBe(0);
        expect(st.edges[id].pos).toBe(id);
        expect(st.edges[id].orientation).toBe(0);
      }
      for (const id of [8, 9, 10, 11]) {
        expect(st.edges[id].pos).toBe(id);
        expect(st.edges[id].orientation).toBe(0);
      }
    };

    // Case 2 (two_matching_corners): keeps Left corners (UFL=0, UBL=3) aligned and swaps UFR <-> UBR
    component.selectCase(1);
    component.setupPracticeCase();
    assertYellowFaceAndF2LIntact();
    const setup2 = cubeStateService.cubeState();
    expect(setup2.corners[0].pos).toBe(0);
    expect(setup2.corners[3].pos).toBe(3);
    expect(setup2.corners[1].pos).toBe(2);
    expect(setup2.corners[2].pos).toBe(1);

    // First 7 moves temporarily show the 1-yellow-corner Sune shape ([0, 1, 1, 1]) before Sune restores Identity
    const midState = RubikGroupAlgebra.applyAlgorithm(setup2, [
      "L'",
      'U',
      'R',
      "U'",
      'L',
      'U',
      "R'",
    ]);
    expect(
      [0, 1, 2, 3].map((pos) => midState.corners.find((c) => c.pos === pos)?.orientation),
    ).toEqual([0, 1, 1, 1]);
    component.onExecuteAlgorithm();
    expect(RubikGroupAlgebra.isIdentity(cubeStateService.cubeState())).toBe(true);

    // Case 1 (no_matching_corners): 1st algo gives 2 matching corners, U' aligns to Left, 2nd algo solves all 4 corners
    component.selectCase(0);
    component.setupPracticeCase();
    assertYellowFaceAndF2LIntact();
    const setup1 = cubeStateService.cubeState();
    expect(setup1.corners[0].pos).toBe(3);
    expect(setup1.corners[1].pos).toBe(2);
    expect(setup1.corners[2].pos).toBe(0);
    expect(setup1.corners[3].pos).toBe(1);

    component.onExecuteAlgorithm();
    assertYellowFaceAndF2LIntact();
    component.alignTopLayerMove("U'");
    const afterU = cubeStateService.cubeState();
    expect(afterU.corners[0].pos).toBe(0);
    expect(afterU.corners[3].pos).toBe(3);

    component.onExecuteAlgorithm();
    assertYellowFaceAndF2LIntact();
    for (const cId of [0, 1, 2, 3]) {
      expect(cubeStateService.cubeState().corners[cId].pos).toBe(cId);
      expect(cubeStateService.cubeState().corners[cId].orientation).toBe(0);
    }

    // Front face Red (R): remaps L -> F and R -> B cleanly
    component.selectFrontFace('R');
    fixture.detectChanges();
    expect(
      Array.from(el.querySelectorAll('.case-algo-pill')).map((n) => n.textContent?.trim()),
    ).toEqual(["F' U B U' F U B' B U B' U B U2 B'", "F' U B U' F U B' B U B' U B U2 B'"]);
    expect(component.currentMnemonic()?.titleEn).toContain("[F' U B U' F U B']");

    component.selectCase(1);
    component.setupPracticeCase();
    expect(RubikGroupAlgebra.isIdentity(cubeStateService.cubeState())).toBe(false);
    component.onExecuteAlgorithm();
    expect(RubikGroupAlgebra.isIdentity(cubeStateService.cubeState())).toBe(true);
  });

  it("updates Step 4 (second_layer_edges) mnemonic dynamically for Move Left/Right triggers and updates Step 8 (orient_yellow_corners_solved) to F2 U L R' F2 L' R U F2", () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(CubeTutorialComponent);
    const component = fixture.componentInstance;
    const cubeStateService = TestBed.inject(CubeStateService);

    fixture.detectChanges();
    vi.advanceTimersByTime(200);

    // Step 4 mnemonic matches Move Left / Move Right triggers & selected front face
    component.selectStep(3);
    expect(component.currentMnemonic()?.titleEn).toContain(
      "U' · Left Trigger [L' U' L] → U · Right [F U F']",
    );
    component.selectCase(1);
    expect(component.currentMnemonic()?.titleEn).toContain(
      "U · Right Trigger [R U R'] → U' · Left [F' U' F]",
    );
    component.selectFrontFace('R');
    expect(component.currentMnemonic()?.titleEn).toContain(
      "U · Right Trigger [B U B'] → U' · Left [R' U' R]",
    );

    // Reset front face back to Green (F) and open Step 8 (orient_yellow_corners_solved)
    component.selectFrontFace('F');
    component.selectStep(7);
    fixture.detectChanges();
    expect(component.currentStep().id).toBe('orient_yellow_corners_solved');
    expect(component.currentStep().detailedGuide).toBeUndefined();
    expect(component.currentStep().cases.map((c) => c.id)).toEqual([
      'solved_face_back',
      'no_solved_face',
    ]);

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.cases-compare-grid.compact')).toBeTruthy();
    expect(el.querySelectorAll('.case-compare-card').length).toBe(2);
    expect(el.querySelector('.front-face-bar')).toBeTruthy();
    expect(el.querySelectorAll('.top-turn-btn').length).toBe(0);

    const pills = Array.from(el.querySelectorAll('.case-algo-pill')).map((n) =>
      n.textContent?.trim(),
    );
    expect(pills).toEqual(["F2 U L R' F2 L' R U F2", "F2 U L R' F2 L' R U F2"]);

    const assertCornersAndF2LIntact = () => {
      const st = cubeStateService.cubeState();
      for (const cId of [0, 1, 2, 3, 4, 5, 6, 7]) {
        expect(st.corners[cId].pos).toBe(cId);
        expect(st.corners[cId].orientation).toBe(0);
      }
      for (const eId of [4, 5, 6, 7, 8, 9, 10, 11]) {
        expect(st.edges[eId].pos).toBe(eId);
        expect(st.edges[eId].orientation).toBe(0);
      }
      for (const eId of [0, 1, 2, 3]) {
        expect(st.edges[eId].pos).toBeLessThan(4);
        expect(st.edges[eId].orientation).toBe(0);
      }
    };

    // Case 1 (solved_face_back): Back edge UB (2) stays solved at pos 2, 1x algorithm solves the cube
    component.selectCase(0);
    component.setupPracticeCase();
    assertCornersAndF2LIntact();
    expect(cubeStateService.cubeState().edges[2].pos).toBe(2);
    expect(RubikGroupAlgebra.isIdentity(cubeStateService.cubeState())).toBe(false);
    component.onExecuteAlgorithm();
    expect(RubikGroupAlgebra.isIdentity(cubeStateService.cubeState())).toBe(true);

    // Case 2 (no_solved_face): H-perm (all 4 top edges opposite) → 1st algo creates 1 solved face (UR at pos 1)
    component.selectCase(1);
    component.setupPracticeCase();
    assertCornersAndF2LIntact();
    for (const eId of [0, 1, 2, 3]) {
      expect(cubeStateService.cubeState().edges[eId].pos).not.toBe(eId);
    }
    component.onExecuteAlgorithm();
    assertCornersAndF2LIntact();
    expect(cubeStateService.cubeState().edges[1].pos).toBe(1); // Right face solved!

    // Rotate view so Red (R) is Back (Front = Orange 'L') and run once more to finish solving the cube
    component.selectFrontFace('L');
    fixture.detectChanges();
    expect(component.activeAlgorithm()).toBe("L2 U B F' L2 B' F U L2");
    component.onExecuteAlgorithm();
    expect(RubikGroupAlgebra.isIdentity(cubeStateService.cubeState())).toBe(true);

    // Red (R) front face remaps F2 U L R' F2 L' R U F2 → R2 U F B' R2 F' B U R2 and solves Case 1 cleanly
    component.selectFrontFace('R');
    fixture.detectChanges();
    expect(
      Array.from(el.querySelectorAll('.case-algo-pill')).map((n) => n.textContent?.trim()),
    ).toEqual(["R2 U F B' R2 F' B U R2", "R2 U F B' R2 F' B U R2"]);
    component.selectCase(0);
    component.setupPracticeCase();
    expect(RubikGroupAlgebra.isIdentity(cubeStateService.cubeState())).toBe(false);
    component.onExecuteAlgorithm();
    expect(RubikGroupAlgebra.isIdentity(cubeStateService.cubeState())).toBe(true);
  });

  it('shows solver loader while computing the 8 tutorial stages and cancels cleanly if closed early', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(CubeTutorialComponent);
    const component = fixture.componentInstance;
    const cubeStateService = TestBed.inject(CubeStateService);

    fixture.detectChanges();
    vi.advanceTimersByTime(200);

    cubeStateService.applyAlgorithm("R U F' L2");

    // Opening solver shows loader immediately before async solve finishes
    component.toggleSolver();
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(component.showSolver()).toBe(true);
    expect(component.isSolving()).toBe(true);
    expect(component.solveResult()).toBeNull();
    expect(el.querySelector('.tutorial-solver-loading')).not.toBeNull();

    // Closing early cancels pending timer
    component.toggleSolver();
    vi.advanceTimersByTime(200);
    fixture.detectChanges();
    expect(component.showSolver()).toBe(false);
    expect(component.isSolving()).toBe(false);
    expect(component.solveResult()).toBeNull();

    // Re-opening completes computation into all 8 tutorial stages
    component.toggleSolver();
    fixture.detectChanges();
    expect(component.isSolving()).toBe(true);
    vi.advanceTimersByTime(200);
    fixture.detectChanges();
    expect(component.isSolving()).toBe(false);
    const sol = component.solveResult();
    expect(sol).not.toBeNull();
    expect(sol?.stages.length).toBe(8);
    expect(sol?.stages[0].stageId).toBe('white_daisy');
    expect(sol?.stages[7].stageId).toBe('orient_yellow_corners_solved');
    expect(el.querySelector('.tutorial-solver-loading')).toBeNull();
    expect(el.querySelectorAll('.stage-row-right .visual-wrap.size-lg').length).toBe(8);
  });
});
