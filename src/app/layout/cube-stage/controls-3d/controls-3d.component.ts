import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { FaceName, StandardMove } from '../../../core/models/cube.models';
import { LanguageService } from '../../../core/i18n/language.service';
import { CubeStateService } from '../../../core/services/cube-state.service';

@Component({
  selector: 'app-controls-3d',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './controls-3d.component.html',
  styleUrl: './controls-3d.component.css',
})
export class Controls3DComponent {
  private readonly router = inject(Router);
  private readonly languageService = inject(LanguageService);
  readonly cubeStateService = inject(CubeStateService);
  readonly t = this.languageService.t;

  readonly isAnimating = input<boolean>(false);

  readonly move = output<StandardMove>();
  readonly reset = output<void>();
  readonly scramble = output<void>();

  readonly activePage = this.cubeStateService.activePage;
  readonly isSolved = this.cubeStateService.isSolved;
  readonly canSolve = this.cubeStateService.canSolve;
  readonly moveHistory = this.cubeStateService.moveHistory;
  readonly redoHistory = this.cubeStateService.redoHistory;
  readonly recentMoves = computed(() => this.moveHistory().slice(-14));

  readonly faceOrder: readonly FaceName[] = ['U', 'D', 'F', 'B', 'L', 'R'];
  readonly sliceMoves: readonly StandardMove[] = ['M', 'E', 'S'];

  readonly faces = computed(() => {
    const tr = this.t();
    return this.faceOrder.map((name) => ({
      name,
      label: tr.faces[name].withCode,
    }));
  });

  onSolve(): void {
    if (this.isAnimating() || !this.canSolve()) return;
    void this.router.navigateByUrl('/solve');
  }

  onUndo(): void {
    this.cubeStateService.undoLastMove();
  }

  onRedo(): void {
    this.cubeStateService.redoLastMove();
  }

  onMoveClick(m: StandardMove): void {
    this.move.emit(m);
  }

  onInverseMove(name: string): void {
    this.move.emit(`${name}'` as StandardMove);
  }

  onDoubleMove(name: string): void {
    this.move.emit(`${name}2` as StandardMove);
  }
}
