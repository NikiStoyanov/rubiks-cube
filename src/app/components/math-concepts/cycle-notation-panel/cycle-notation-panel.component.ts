import {
  Component,
  ChangeDetectionStrategy,
  inject,
  input,
  output,
  computed,
  model,
} from '@angular/core';
import { MathViewComponent } from '../../shared/math-view/math-view.component';
import { MoveAnalysis, DisjointCycle, CycleFilter, CycleAnalysisScope } from '../../../types/cube';
import { LanguageService } from '../../../services/language.service';

@Component({
  selector: 'app-cycle-notation-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MathViewComponent],
  templateUrl: './cycle-notation-panel.component.html',
  styleUrl: './cycle-notation-panel.component.css',
})
export class CycleNotationPanelComponent {
  private languageService = inject(LanguageService);
  readonly t = this.languageService.t;
  readonly language = this.languageService.language;

  analysis = input<MoveAnalysis | null>(null);
  lastMove = input<string>('');
  showCycleArrows = input<boolean>(true);
  cycleFilter = model<CycleFilter>('all');
  cycleScope = model<CycleAnalysisScope>('cumulative');

  toggleCycleArrows = output<boolean>();

  readonly showCornerCycles = computed(() => this.cycleFilter() !== 'edges');
  readonly showEdgeCycles = computed(() => this.cycleFilter() !== 'corners');

  setCycleFilter(filter: CycleFilter): void {
    this.cycleFilter.set(filter);
  }

  setCycleScope(scope: CycleAnalysisScope): void {
    this.cycleScope.set(scope);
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

  readonly paritySign = computed(() => (this.isEvenParity() ? '+1' : '-1'));

  readonly parityDisplayText = computed(() => {
    const parity = this.analysis()?.parity;
    if (!parity) return '';
    if (this.language() === 'bg') {
      return parity === 'even' ? 'ЧЕТНА (+1)' : 'НЕЧЕТНА (-1)';
    }
    return `${parity.toUpperCase()} (${this.paritySign()})`;
  });

  readonly activeMoveDisplay = computed(() => {
    const analyzed = this.analysis()?.move?.trim();
    const raw = analyzed || this.lastMove().trim();
    if (!raw || raw === 'e (Identity)') return '';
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
