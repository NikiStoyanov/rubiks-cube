import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { MathViewComponent } from '../../../shared/components/math-view/math-view.component';
import {
  INITIAL_CORNERS,
  INITIAL_EDGES,
  RubikGroupAlgebra,
} from '../../../core/math/group-algebra';
import { type StandardMove } from '../../../core/models/cube.models';
import { LanguageService } from '../../../core/i18n/language.service';

@Component({
  selector: 'app-stabilizer-inspector',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MathViewComponent],
  templateUrl: './stabilizer-inspector.component.html',
  styleUrl: './stabilizer-inspector.component.css',
})
export class StabilizerInspectorComponent {
  private readonly languageService = inject(LanguageService);
  readonly t = this.languageService.t;

  readonly selectedPieceType = input<'corner' | 'edge'>('corner');
  readonly selectedPieceId = input<number>(0);
  readonly isAnimating = input<boolean>(false);

  readonly applyMove = output<StandardMove>();

  readonly pieceName = computed(() => {
    return this.selectedPieceType() === 'corner'
      ? INITIAL_CORNERS[this.selectedPieceId()]?.name || 'UFL'
      : INITIAL_EDGES[this.selectedPieceId()]?.name || 'UF';
  });

  readonly orbitSize = computed(() => (this.selectedPieceType() === 'corner' ? 8 : 12));
  readonly orientedOrbitSize = 24;

  readonly posStabilizerFormula = computed(() => {
    const p = this.pieceName();
    return `|\\mathrm{Stab}_G(\\mathrm{${p}})| = \\frac{|G|}{|\\mathrm{Orb}(\\mathrm{${p}})|} = \\frac{|G|}{${this.orbitSize()}}`;
  });

  readonly orientedStabilizerFormula = computed(() => {
    return `|\\mathrm{Stab}_G(x_{\\mathrm{oriented}})| = \\frac{|G|}{${this.orientedOrbitSize}}`;
  });

  readonly candidateMoves: readonly StandardMove[] = [
    'U',
    "U'",
    'U2',
    'D',
    "D'",
    'D2',
    'L',
    "L'",
    'L2',
    'R',
    "R'",
    'R2',
    'F',
    "F'",
    'F2',
    'B',
    "B'",
    'B2',
    'M',
    'E',
    'S',
  ];

  readonly generatorCheck = computed(() => {
    return RubikGroupAlgebra.inspectPieceStabilizer(
      this.selectedPieceType(),
      this.selectedPieceId(),
      this.candidateMoves,
    );
  });

  getMoveTooltip(item: {
    move: StandardMove;
    fixesPos: boolean;
    fixesOrientation: boolean;
  }): string {
    const tr = this.t();
    const tpl = item.fixesOrientation
      ? tr.stabFixesTooltip
      : item.fixesPos
        ? tr.stabTwistsTooltip
        : tr.stabMovesTooltip;
    return this.languageService.format(tpl, {
      move: item.move,
      piece: this.pieceName(),
    });
  }
}
