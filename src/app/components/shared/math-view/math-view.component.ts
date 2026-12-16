import { Component, input, computed, ChangeDetectionStrategy } from '@angular/core';
import katex from 'katex';

export function normalizeMathLatex(input: string): string {
  if (!input) return '';
  let s = input;
  // Fix escape characters if JS string literals swallowed backslashes
  s = s.replace(/\text\b/g, '\\text');
  s = s.replace(/\frac\b/g, '\\frac');
  s = s.replace(/\times\b/g, '\\times');
  s = s.replace(/\vdots\b/g, '\\vdots');
  // Normalize operator names safely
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
      [class]="'math-view-host ' + (block() ? 'math-view-block ' : 'math-view-inline ') + className()"
      [innerHTML]="html()"
    ></span>
  `,
  styles: `
    .math-view-block {
      display: block;
      margin: 0.25rem 0;
      text-align: center;
      max-width: 100%;
      overflow-x: auto;
      overflow-y: visible;
      padding: 0.125rem 0;
    }

    .math-view-inline {
      display: inline;
      vertical-align: middle;
    }
  `,
})
export class MathViewComponent {
  math = input.required<string>();
  block = input<boolean>(false);
  className = input<string>('');

  readonly html = computed(() => {
    const raw = this.math();
    const sanitized = normalizeMathLatex(raw);
    try {
      return katex.renderToString(sanitized, {
        displayMode: this.block(),
        throwOnError: false,
        strict: false,
        trust: true,
      });
    } catch (e) {
      console.error('KaTeX error:', e);
      return `<span style="color: #fbbf24; font-family: var(--font-mono);">${raw}</span>`;
    }
  });
}
