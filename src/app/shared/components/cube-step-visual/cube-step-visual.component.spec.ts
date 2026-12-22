import { TestBed } from '@angular/core/testing';
import { CubeStepVisualComponent } from './cube-step-visual.component';
import { TUTORIAL_STEPS } from '../../../features/tutorial/data/tutorial-steps.data';
import { FACE_COLORS } from '../../../core/math/group-algebra';
import { LanguageService } from '../../../core/i18n/language.service';

describe('CubeStepVisualComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CubeStepVisualComponent],
    }).compileComponents();
  });

  it('renders crisp isometric SVG goal visuals for all 8 tutorial & solver steps', () => {
    const fixture = TestBed.createComponent(CubeStepVisualComponent);
    fixture.componentRef.setInput('mode', 'goal');

    for (const step of TUTORIAL_STEPS) {
      fixture.componentRef.setInput('stepId', step.id);
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      const svg = el.querySelector('svg');
      expect(svg).toBeTruthy();
      expect(svg!.querySelectorAll('polygon').length).toBeGreaterThanOrEqual(27);

      const dCells = svg!.querySelectorAll('g rect[width="19"]');
      if (step.id === 'white_cross' || step.id === 'first_layer_corners') {
        expect(dCells.length).toBe(9);
      } else {
        expect(dCells.length).toBe(0);
      }

      if (step.id === 'orient_yellow_corners_solved') {
        const comp = fixture.componentInstance;
        expect(comp.uPolygons().every((p) => p.fill === FACE_COLORS.U)).toBe(true);
        expect(comp.fPolygons().every((p) => p.fill === FACE_COLORS.F)).toBe(true);
        expect(comp.rPolygons().every((p) => p.fill === FACE_COLORS.R)).toBe(true);
      }
    }

    fixture.componentRef.setInput('size', 'xs');
    fixture.componentRef.setInput('showCaption', false);
    fixture.componentRef.setInput('stepId', 'white_cross');
    fixture.detectChanges();
    const xsEl = fixture.nativeElement as HTMLElement;
    expect(xsEl.querySelector('.visual-wrap.size-xs svg')).toBeTruthy();
    expect(xsEl.querySelector('.view-caption')).toBeNull();
  }, 15000);

  it('renders dedicated SVG case visuals for every tutorial sub-case and remaps frontFace', () => {
    const fixture = TestBed.createComponent(CubeStepVisualComponent);
    const lang = TestBed.inject(LanguageService);
    fixture.componentRef.setInput('mode', 'case');

    for (const step of TUTORIAL_STEPS) {
      fixture.componentRef.setInput('stepId', step.id);
      const stepTr = lang.t().tutorialSteps[step.id];
      for (const c of step.cases) {
        fixture.componentRef.setInput('caseId', c.id);
        fixture.detectChanges();

        const el = fixture.nativeElement as HTMLElement;
        expect(el.querySelector('svg')).toBeTruthy();
        expect(fixture.componentInstance.uPolygons().length).toBe(9);
        expect(fixture.componentInstance.fPolygons().length).toBe(9);
        expect(fixture.componentInstance.rPolygons().length).toBe(9);
        expect(stepTr.cases[c.id]?.when.length).toBeGreaterThan(0);
        expect(stepTr.cases[c.id]?.badge.length).toBeGreaterThan(0);
      }
    }

    fixture.componentRef.setInput('stepId', 'white_cross');
    fixture.componentRef.setInput('caseId', 'daisy');
    fixture.componentRef.setInput('frontFace', 'B');
    fixture.detectChanges();
    expect(fixture.componentInstance.fPolygons()[4].fill).toBe(FACE_COLORS.B);
    expect(fixture.componentInstance.rPolygons()[4].fill).toBe(FACE_COLORS.L);
  });
});
