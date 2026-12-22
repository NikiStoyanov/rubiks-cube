import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MathViewComponent } from '../../../shared/components/math-view/math-view.component';
import { TablistKeyboardDirective } from '../../../shared/directives/tablist-keyboard.directive';
import { RubikGroupAlgebra } from '../../../core/math/group-algebra';
import { LanguageService } from '../../../core/i18n/language.service';

export interface CommutatorPreset {
  readonly id: 'sexy' | 'corner3Cycle' | 'edge3Cycle' | 'aPerm';
  readonly label: string;
  readonly a: string;
  readonly b: string;
  readonly type: 'commutator' | 'conjugate';
}

@Component({
  selector: 'app-commutator-lab',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MathViewComponent, TablistKeyboardDirective],
  templateUrl: './commutator-lab.component.html',
  styleUrl: './commutator-lab.component.css',
})
export class CommutatorLabComponent {
  private readonly languageService = inject(LanguageService);
  readonly t = this.languageService.t;

  readonly isAnimating = input<boolean>(false);
  readonly applyAlgorithm = output<string>();

  readonly algoA = signal<string>('R');
  readonly algoB = signal<string>('U');
  readonly mode = signal<'commutator' | 'conjugate'>('commutator');

  readonly commutatorStr = computed(() =>
    RubikGroupAlgebra.makeCommutator(this.algoA(), this.algoB()),
  );
  readonly conjugateStr = computed(() =>
    RubikGroupAlgebra.makeConjugate(this.algoA(), this.algoB()),
  );
  readonly invA = computed(() => RubikGroupAlgebra.invertAlgorithm(this.algoA()));
  readonly invB = computed(() => RubikGroupAlgebra.invertAlgorithm(this.algoB()));

  readonly activeSequence = computed(() =>
    this.mode() === 'commutator' ? this.commutatorStr() : this.conjugateStr(),
  );

  readonly activeMoves = computed(() => RubikGroupAlgebra.parseAlgorithm(this.activeSequence()));

  readonly formulaPrefix = computed(() => {
    return this.mode() === 'commutator'
      ? '[A, B] = A \\cdot B \\cdot A^{-1} \\cdot B^{-1} ='
      : 'A \\cdot B \\cdot A^{-1} =';
  });

  readonly presets = computed<readonly CommutatorPreset[]>(() => {
    const p = this.t().commutatorPresets;
    return [
      { id: 'sexy', label: p.sexy, a: 'R', b: 'U', type: 'commutator' },
      { id: 'corner3Cycle', label: p.corner3Cycle, a: 'R', b: "U' L' U", type: 'commutator' },
      { id: 'edge3Cycle', label: p.edge3Cycle, a: "M'", b: 'U2', type: 'commutator' },
      { id: 'aPerm', label: p.aPerm, a: 'R2', b: "D2 R' U' R D2 R' U R'", type: 'conjugate' },
    ];
  });

  isPresetActive(p: { a: string; b: string; type: 'commutator' | 'conjugate' }): boolean {
    return (
      this.mode() === p.type &&
      this.algoA().trim() === p.a.trim() &&
      this.algoB().trim() === p.b.trim()
    );
  }

  swapOps(): void {
    const currentA = this.algoA();
    this.algoA.set(this.algoB());
    this.algoB.set(currentA);
  }

  setMode(m: 'commutator' | 'conjugate'): void {
    this.mode.set(m);
  }

  selectPreset(p: { a: string; b: string; type: 'commutator' | 'conjugate' }): void {
    this.algoA.set(p.a);
    this.algoB.set(p.b);
    this.mode.set(p.type);
  }

  handleApply(): void {
    this.applyAlgorithm.emit(this.activeSequence());
  }
}
