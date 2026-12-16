import { TestBed } from '@angular/core/testing';
import { CubeStepVisualComponent } from './cube-step-visual.component';
import { TUTORIAL_STEPS, FACE_COLORS } from '../../../math/group-algebra';

describe('CubeStepVisualComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CubeStepVisualComponent],
    }).compileComponents();
  });

  it('renders crisp isometric SVG goal visuals for all 7 tutorial & solver steps', () => {
    const fixture = TestBed.createComponent(CubeStepVisualComponent);
    fixture.componentRef.setInput('mode', 'goal');

    for (const step of TUTORIAL_STEPS) {
      fixture.componentRef.setInput('stepId', step.id);
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      const svg = el.querySelector('svg');
      expect(svg).toBeTruthy();
      expect(svg!.querySelectorAll('polygon').length).toBeGreaterThanOrEqual(27);

      // Steps 1 & 2 show Bottom (D) inspection plate
      const dCells = svg!.querySelectorAll('g rect[width="19"]');
      if (step.id === 'white_cross' || step.id === 'first_layer_corners') {
        expect(dCells.length).toBe(9);
      } else {
        expect(dCells.length).toBe(0);
      }

      // Final step must show 100% solved visible faces (U=Yellow, F=Green, R=Red)
      if (step.id === 'orient_yellow_corners_solved') {
        const comp = fixture.componentInstance;
        expect(comp.uPolygons().every((p) => p.fill === FACE_COLORS.U)).toBe(true);
        expect(comp.fPolygons().every((p) => p.fill === FACE_COLORS.F)).toBe(true);
        expect(comp.rPolygons().every((p) => p.fill === FACE_COLORS.R)).toBe(true);
      }
    }

    // Compact 'xs' mode with caption hidden for accordion step headers
    fixture.componentRef.setInput('size', 'xs');
    fixture.componentRef.setInput('showCaption', false);
    fixture.componentRef.setInput('stepId', 'white_cross');
    fixture.detectChanges();
    const xsEl = fixture.nativeElement as HTMLElement;
    expect(xsEl.querySelector('.visual-wrap.size-xs svg')).toBeTruthy();
    expect(xsEl.querySelector('.view-caption')).toBeNull();
  }, 15000);

  it('renders dedicated SVG case visuals for every tutorial sub-case', () => {
    const fixture = TestBed.createComponent(CubeStepVisualComponent);
    fixture.componentRef.setInput('mode', 'case');

    for (const step of TUTORIAL_STEPS) {
      fixture.componentRef.setInput('stepId', step.id);
      for (const c of step.cases) {
        fixture.componentRef.setInput('caseId', c.id);
        fixture.detectChanges();

        const el = fixture.nativeElement as HTMLElement;
        const svg = el.querySelector('svg');
        expect(svg).toBeTruthy();
        expect(fixture.componentInstance.uPolygons().length).toBe(9);
        expect(fixture.componentInstance.fPolygons().length).toBe(9);
        expect(fixture.componentInstance.rPolygons().length).toBe(9);
        expect(c.whenBg?.length).toBeGreaterThan(0);
        expect(c.badgeBg?.length).toBeGreaterThan(0);
      }
      expect(step.detailedGuideBg).toBeUndefined();
      expect(step.detailedGuide).toBeUndefined();
    }

    // Dynamic frontFace remaps white_cross diagram stickers (e.g. Green -> Blue)
    fixture.componentRef.setInput('stepId', 'white_cross');
    fixture.componentRef.setInput('caseId', 'daisy');
    fixture.componentRef.setInput('frontFace', 'B');
    fixture.detectChanges();
    // Front face middle column center (index 4 in 3x3 row-major fPolygons) reflects Blue (#3b82f6)
    expect(fixture.componentInstance.fPolygons()[4].fill).toBe(FACE_COLORS.B);
    expect(fixture.componentInstance.rPolygons()[4].fill).toBe(FACE_COLORS.L);

    const daisyStep = TUTORIAL_STEPS[0];
    expect(daisyStep.id).toBe('white_daisy');
    expect(daisyStep.cases.map((c) => c.id)).toEqual([
      'daisy_left_mid',
      'daisy_right_mid',
      'daisy_top_front',
      'daisy_bottom_front',
      'daisy_underneath',
    ]);
  });
});
