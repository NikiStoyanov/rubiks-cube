import { TestBed } from '@angular/core/testing';
import { MathViewComponent, normalizeMathLatex } from './math-view.component';

describe('MathViewComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MathViewComponent],
    }).compileComponents();
  });

  it('renders KaTeX directly without stripping fraction positioning styles or MathML', () => {
    const fixture = TestBed.createComponent(MathViewComponent);
    fixture.componentRef.setInput(
      'math',
      '|\\mathrm{Stab}_G(\\mathrm{UBR})| = \\frac{|G|}{|\\mathrm{Orb}(\\mathrm{UBR})|} = \\frac{|G|}{8}',
    );
    fixture.componentRef.setInput('block', true);
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.math-view-block')).not.toBeNull();
    expect(el.querySelector('.katex-mathml math')).not.toBeNull();
    expect(el.querySelector('.katex-html')).not.toBeNull();
    expect(el.querySelectorAll('.frac-line').length).toBe(2);

    const styledVlistChild = Array.from(el.querySelectorAll('.katex-html .vlist > span')).find(
      (node) => Boolean((node as HTMLElement).style.top),
    );
    expect(styledVlistChild).toBeDefined();
  }, 15000);

  it('updates formula reactively when inputs change and normalizes swallowed escapes', () => {
    const fixture = TestBed.createComponent(MathViewComponent);
    fixture.componentRef.setInput('math', 'g = e');
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('g=e');

    fixture.componentRef.setInput(
      'math',
      '|\\mathrm{Stab}_G(x_{\\mathrm{oriented}})| = \\frac{|G|}{24}',
    );
    fixture.detectChanges();
    expect(el.querySelectorAll('.frac-line').length).toBe(1);
    expect(el.textContent).toContain('oriented');

    expect(normalizeMathLatex('')).toBe('');
    expect(normalizeMathLatex('\text{UBR}')).toBe('\\text{UBR}');
    expect(normalizeMathLatex('mathrm{Stab}_H')).toBe('\\mathrm{Stab}_H');
    expect(normalizeMathLatex('\frac{1}{2}')).toBe('\\frac{1}{2}');
    expect(normalizeMathLatex('\vdots')).toBe('\\vdots');
    expect(normalizeMathLatex('\times 2')).toBe('\\times 2');
    expect(normalizeMathLatex('operatorname{Orb}')).toBe('\\mathrm{Orb}');
  });
});
