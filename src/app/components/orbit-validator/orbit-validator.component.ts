import { Component, ChangeDetectionStrategy, computed, inject } from '@angular/core';
import { LanguageService } from '../../services/language.service';
import { CubeStateService } from '../../services/cube-state.service';
import { MathViewComponent } from '../shared/math-view/math-view.component';

export interface CosetMatrixEntry {
  idx: number;
  twist: 0 | 1 | 2;
  flip: 0 | 1;
  parityMismatch: boolean;
  isSolvable: boolean;
}

@Component({
  selector: 'app-orbit-validator',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MathViewComponent],
  templateUrl: './orbit-validator.component.html',
  styleUrl: './orbit-validator.component.css',
})
export class OrbitValidatorComponent {
  private readonly languageService = inject(LanguageService);
  private readonly cubeStateService = inject(CubeStateService);

  readonly language = this.languageService.language;
  readonly t = this.languageService.t;
  readonly cubeState = this.cubeStateService.cubeState;
  readonly isSolved = this.cubeStateService.isSolved;
  readonly isAnimating = this.cubeStateService.isAnimating;
  readonly val = this.cubeStateService.orbitValidation;

  readonly cornerInvariantMath = computed(
    () =>
      `\\sum_{i=0}^{7} r_i = ${this.val().cornerTwistRawSum} \\equiv ${this.val().cornerTwistSum} \\pmod 3`,
  );

  readonly edgeInvariantMath = computed(
    () =>
      `\\sum_{j=0}^{11} w_j = ${this.val().edgeFlipRawSum} \\equiv ${this.val().edgeFlipSum} \\pmod 2`,
  );

  readonly parityInvariantMath = computed(() => {
    const v = this.val();
    const sgnC = v.cornerParity === 'even' ? '+1' : '-1';
    const sgnE = v.edgeParity === 'even' ? '+1' : '-1';
    return v.isParityValid
      ? `\\mathrm{sgn}(\\sigma) = \\mathrm{sgn}(\\tau) = ${sgnC}`
      : `\\mathrm{sgn}(\\sigma) = ${sgnC} \\neq ${sgnE} = \\mathrm{sgn}(\\tau)`;
  });

  readonly cosetList: readonly CosetMatrixEntry[] = Array.from({ length: 12 }, (_, idx) => {
    const twist = Math.floor(idx / 4) as 0 | 1 | 2;
    const flip = (Math.floor(idx / 2) % 2) as 0 | 1;
    const parityMismatch = idx % 2 === 1;
    return {
      idx,
      twist,
      flip,
      parityMismatch,
      isSolvable: idx === 0,
    };
  });

  onSimulateCornerTwist(): void {
    this.cubeStateService.tamperState('twist');
  }

  onSimulateEdgeFlip(): void {
    this.cubeStateService.tamperState('flip');
  }

  onSimulatePieceSwap(): void {
    this.cubeStateService.tamperState('swap');
  }

  onRepair(): void {
    this.cubeStateService.tamperState('repair');
  }

  onResetSolved(): void {
    this.cubeStateService.reset();
  }

  onSelectCoset(entry: CosetMatrixEntry): void {
    this.cubeStateService.applyCoset(entry.twist, entry.flip, entry.parityMismatch);
  }
}
