import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { MathViewComponent } from '../../../shared/components/math-view/math-view.component';
import {
  INITIAL_CORNERS,
  INITIAL_EDGES,
  RubikGroupAlgebra,
} from '../../../core/math/group-algebra';
import { SUBGROUP_PRESETS } from '../data/math-presets.data';
import { type SubgroupId } from '../../../core/models/cube.models';
import { LanguageService } from '../../../core/i18n/language.service';

@Component({
  selector: 'app-orbit-visualizer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MathViewComponent],
  templateUrl: './orbit-visualizer.component.html',
  styleUrl: './orbit-visualizer.component.css',
})
export class OrbitVisualizerComponent {
  private readonly languageService = inject(LanguageService);
  readonly t = this.languageService.t;
  readonly subgroupPresets = SUBGROUP_PRESETS;

  readonly selectedPieceType = input<'corner' | 'edge'>('corner');
  readonly selectedPieceId = input<number>(0);
  readonly activeSubgroupId = input<SubgroupId>('full');

  readonly selectPiece = output<{ type: 'corner' | 'edge'; id: number }>();
  readonly selectSubgroup = output<SubgroupId>();

  readonly currentPieceName = computed(() => {
    return this.selectedPieceType() === 'corner'
      ? INITIAL_CORNERS[this.selectedPieceId()]?.name || 'UFL'
      : INITIAL_EDGES[this.selectedPieceId()]?.name || 'UF';
  });

  readonly orbitTheoremFormula = computed(() => {
    const piece = this.currentPieceName();
    return `|H| = |\\mathrm{Orb}_H(\\text{${piece}})| \\times |\\mathrm{Stab}_H(\\text{${piece}})|`;
  });

  readonly activeSubgroup = computed(() => {
    const id = this.activeSubgroupId();
    return SUBGROUP_PRESETS.find((s) => s.id === id) || SUBGROUP_PRESETS[0];
  });

  readonly orbitData = computed(() => {
    return RubikGroupAlgebra.computeOrbit(
      this.selectedPieceType(),
      this.selectedPieceId(),
      this.activeSubgroup().generators,
    );
  });

  readonly availablePieces = computed(() => {
    return this.selectedPieceType() === 'corner' ? INITIAL_CORNERS : INITIAL_EDGES;
  });

  readonly isTransitive = computed(() => {
    const totalPositions = this.selectedPieceType() === 'corner' ? 8 : 12;
    return this.orbitData().orbitPositions.length === totalPositions;
  });

  isPieceInOrbit(id: number): boolean {
    return this.orbitData().orbitPositions.includes(id);
  }

  onTypeClick(type: 'corner' | 'edge'): void {
    this.selectPiece.emit({ type, id: 0 });
  }

  onPieceClick(id: number): void {
    this.selectPiece.emit({ type: this.selectedPieceType(), id });
  }

  onSubgroupChange(event: Event): void {
    const id = (event.target as HTMLSelectElement).value as SubgroupId;
    this.selectSubgroup.emit(id);
  }
}
