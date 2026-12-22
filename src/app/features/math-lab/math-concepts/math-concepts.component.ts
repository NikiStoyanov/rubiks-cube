import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LanguageService } from '../../../core/i18n/language.service';
import { CubeStateService } from '../../../core/services/cube-state.service';
import {
  type CycleAnalysisScope,
  type CycleFilter,
  type MathLabTab,
  type StandardMove,
  type SubgroupId,
} from '../../../core/models/cube.models';
import { TablistKeyboardDirective } from '../../../shared/directives/tablist-keyboard.directive';
import { OrbitVisualizerComponent } from '../orbit-visualizer/orbit-visualizer.component';
import { StabilizerInspectorComponent } from '../stabilizer-inspector/stabilizer-inspector.component';
import { CycleNotationPanelComponent } from '../cycle-notation-panel/cycle-notation-panel.component';
import { CommutatorLabComponent } from '../commutator-lab/commutator-lab.component';
import { OrderCycleStepperComponent } from '../order-cycle-stepper/order-cycle-stepper.component';
import { SubgroupExplorerComponent } from '../subgroup-explorer/subgroup-explorer.component';

@Component({
  selector: 'app-math-concepts',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    TablistKeyboardDirective,
    OrbitVisualizerComponent,
    StabilizerInspectorComponent,
    CycleNotationPanelComponent,
    CommutatorLabComponent,
    OrderCycleStepperComponent,
    SubgroupExplorerComponent,
  ],
  templateUrl: './math-concepts.component.html',
  styleUrl: './math-concepts.component.css',
})
export class MathConceptsComponent {
  private readonly languageService = inject(LanguageService);
  readonly cubeStateService = inject(CubeStateService);

  readonly t = this.languageService.t;

  readonly selectedPieceType = this.cubeStateService.selectedPieceType;
  readonly selectedPieceId = this.cubeStateService.selectedPieceId;
  readonly activeSubgroupId = this.cubeStateService.activeSubgroupId;
  readonly analysis = this.cubeStateService.activeCycleAnalysis;
  readonly lastMoveDisplay = this.cubeStateService.lastMoveDisplay;
  readonly showCycleArrows = this.cubeStateService.showCycleArrows;
  readonly cycleFilter = this.cubeStateService.cycleFilter;
  readonly cycleScope = this.cubeStateService.cycleScope;
  readonly isSolved = this.cubeStateService.isSolved;
  readonly isAnimating = this.cubeStateService.isAnimating;
  readonly activeTab = this.cubeStateService.activeTab;

  setActiveTab(tab: MathLabTab): void {
    this.cubeStateService.setActiveTab(tab);
  }

  handleSelectPiece(event: { type: 'corner' | 'edge'; id: number }): void {
    this.cubeStateService.setSelectedPiece(event.type, event.id);
  }

  handleSelectSubgroup(id: SubgroupId): void {
    this.cubeStateService.setActiveSubgroup(id);
  }

  handleApplyMove(move: StandardMove): void {
    this.cubeStateService.applyMove(move);
  }

  handleApplyAlgorithm(algo: { algo: string; onComplete?: () => void } | string): void {
    this.cubeStateService.applyAlgorithm(algo);
  }

  handleToggleCycleArrows(show: boolean): void {
    this.cubeStateService.setShowCycleArrows(show);
  }

  handleCycleFilterChange(filter: CycleFilter): void {
    this.cubeStateService.setCycleFilter(filter);
  }

  handleCycleScopeChange(scope: CycleAnalysisScope): void {
    this.cubeStateService.setCycleScope(scope);
  }
}
