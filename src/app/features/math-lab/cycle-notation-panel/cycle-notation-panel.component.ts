import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  model,
  output,
} from '@angular/core';
import { MathViewComponent } from '../../../shared/components/math-view/math-view.component';
import { TablistKeyboardDirective } from '../../../shared/directives/tablist-keyboard.directive';
import {
  type CycleAnalysisScope,
  type CycleFilter,
  type DisjointCycle,
  type MoveAnalysis,
} from '../../../core/models/cube.models';
import { LanguageService } from '../../../core/i18n/language.service';

@Component({
  selector: 'app-cycle-notation-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MathViewComponent, TablistKeyboardDirective],
  templateUrl: './cycle-notation-panel.component.html',
  styleUrl: './cycle-notation-panel.component.css',
})
export class CycleNotationPanelComponent {
  private readonly languageService = inject(LanguageService);
  readonly t = this.languageService.t;

  readonly analysis = input<MoveAnalysis | null>(null);
  readonly lastMove = input<string>('');
  readonly showCycleArrows = input<boolean>(true);
  readonly cycleFilter = model<CycleFilter>('all');
  readonly cycleScope = model<CycleAnalysisScope>('cumulative');

  readonly toggleCycleArrows = output<boolean>();

  readonly showCornerCycles = computed(() => this.cycleFilter() !== 'edges');
  readonly showEdgeCycles = computed(() => this.cycleFilter() !== 'corners');

  setCycleFilter(filter: CycleFilter): void {
    this.cycleFilter.set(filter);
  }

  setCycleScope(scope: CycleAnalysisScope): void {
    this.cycleScope.set(scope);
  }

  formatCycleLength(len: number): string {
    return this.languageService.format(this.t().cycleLengthTemplate, { len });
  }

  private formatCycles(cycles: DisjointCycle[]): string {
    if (!cycles || cycles.length === 0) return '';
    return cycles
      .map((c) => `(${c.elements.map((el) => `\\mathrm{${el}}`).join(' \\to ')})`)
      .join('\\; ');
  }

  readonly cornerCycleStr = computed(() => {
    const a = this.analysis();
    return a ? this.formatCycles(a.cornerCycles) : '';
  });

  readonly edgeCycleStr = computed(() => {
    const a = this.analysis();
    return a ? this.formatCycles(a.edgeCycles) : '';
  });

  readonly isEvenParity = computed(() => this.analysis()?.parity !== 'odd');

  readonly parityDisplayText = computed(() => {
    const parity = this.analysis()?.parity;
    if (!parity) return '';
    return parity === 'even' ? this.t().parityEvenDisplay : this.t().parityOddDisplay;
  });

  readonly activeMoveDisplay = computed(() => {
    const analyzed = this.analysis()?.move?.trim();
    const raw = analyzed || this.lastMove().trim();
    if (!raw || raw === this.t().stateIdentityLabel || raw === 'e (Identity)') return '';
    const tokens = raw.split(/\s+/);
    if (tokens.length > 4) {
      return `${tokens.slice(0, 3).join(' ')} … (${tokens.length})`;
    }
    return raw;
  });

  readonly activeMoveTooltip = computed(() => {
    return this.analysis()?.move?.trim() || this.lastMove().trim();
  });
}
