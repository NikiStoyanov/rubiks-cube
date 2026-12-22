import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  input,
  viewChild,
} from '@angular/core';
import katex from 'katex';

export function normalizeMathLatex(inputStr: string): string {
  if (!inputStr) return '';
  let s = inputStr;
  s = s.replace(/\text\b/g, '\\text');
  s = s.replace(/\frac\b/g, '\\frac');
  s = s.replace(/\times\b/g, '\\times');
  s = s.replace(/\vdots\b/g, '\\vdots');
  s = s.replace(/(^|[^\\])mathrm\b/g, '$1\\mathrm');
  s = s.replace(/(^|[^\\])operatorname\b/g, '$1\\operatorname');
  s = s.replace(/\\?operatorname\s*\{?Orb\}?/g, '\\mathrm{Orb}');
  s = s.replace(/\\?operatorname\s*\{?Stab\}?/g, '\\mathrm{Stab}');
  s = s.replace(/\\?mathrm\s*\{?Orb\}?/g, '\\mathrm{Orb}');
  s = s.replace(/\\?mathrm\s*\{?Stab\}?/g, '\\mathrm{Stab}');
  return s;
}

@Component({
  selector: 'app-math-view',
  templateUrl: './math-view.component.html',
  styleUrl: './math-view.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MathViewComponent {
  readonly math = input.required<string>();
  readonly block = input<boolean>(false);
  readonly className = input<string>('');

  private readonly mathHost = viewChild.required<ElementRef<HTMLElement>>('mathHost');

  constructor() {
    effect(() => {
      const hostEl = this.mathHost().nativeElement;
      const raw = this.math();
      const sanitized = normalizeMathLatex(raw);

      try {
        katex.render(sanitized, hostEl, {
          displayMode: this.block(),
          throwOnError: false,
          strict: false,
          trust: false,
        });
      } catch (e) {
        console.error('KaTeX error:', e);
        hostEl.textContent = raw;
      }
    });
  }
}
