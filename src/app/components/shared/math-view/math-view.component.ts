import {
  Component,
  ChangeDetectionStrategy,
  ElementRef,
  effect,
  input,
  viewChild,
} from '@angular/core';
import katex from 'katex';

export function normalizeMathLatex(input: string): string {
  if (!input) return '';
  let s = input;
  // Recover common TeX commands if JS string literals swallowed a backslash (\t, \f, etc.)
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
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span
      #mathHost
      [class]="
        'math-view-host ' + (block() ? 'math-view-block ' : 'math-view-inline ') + className()
      "
    ></span>
  `,
  styles: `
    :host {
      display: inline-block;
      max-width: 100%;
    }

    :host(:has(.math-view-block)) {
      display: block;
      width: 100%;
    }

    .math-view-block {
      display: block;
      width: 100%;
      max-width: 100%;
      margin: 0.15rem 0;
      padding: 0.4rem 0.25rem;
      text-align: center;
      overflow-x: auto;
      overflow-y: hidden;
      scrollbar-width: thin;
      box-sizing: border-box;
    }

    .math-view-inline {
      display: inline;
      vertical-align: baseline;
    }
  `,
})
export class MathViewComponent {
  math = input.required<string>();
  block = input<boolean>(false);
  className = input<string>('');

  private readonly mathHost = viewChild.required<ElementRef<HTMLElement>>('mathHost');

  constructor() {
    effect(() => {
      const hostEl = this.mathHost().nativeElement;
      const raw = this.math();
      const sanitized = normalizeMathLatex(raw);

      try {
        // Render directly into the host DOM element so Angular's HTML sanitizer
        // never strips KaTeX positioning styles (top/height) or MathML elements.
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
