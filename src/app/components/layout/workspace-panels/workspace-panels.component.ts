import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CubeStateService } from '../../../services/cube-state.service';
import { WorkspacePanel } from '../../../types/cube';
import { SolveModalComponent } from '../../shared/solve-modal/solve-modal.component';
import { ShareModalComponent } from '../../shared/share-modal/share-modal.component';
import { ShortcutsModalComponent } from '../../shared/shortcuts-modal/shortcuts-modal.component';
import { SettingsModalComponent } from '../../shared/settings-modal/settings-modal.component';
import { CubeMovesGuideComponent } from '../../shared/cube-moves-guide/cube-moves-guide.component';

/**
 * Right-column workspace container rendering either the active tool panel
 * (Solve, Share, Settings, Shortcuts, Moves Guide) or the current routed page.
 */
@Component({
  selector: 'app-workspace-panels',
  imports: [
    RouterOutlet,
    SolveModalComponent,
    ShareModalComponent,
    ShortcutsModalComponent,
    SettingsModalComponent,
    CubeMovesGuideComponent,
  ],
  templateUrl: './workspace-panels.component.html',
  styleUrl: './workspace-panels.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WorkspacePanelsComponent {
  private readonly cubeStateService = inject(CubeStateService);

  readonly activePanel = input<WorkspacePanel | null>(null);
  readonly closePanel = output<void>();
  readonly openShortcuts = output<void>();

  handleScramble(): void {
    this.cubeStateService.scramble(20);
  }

  handleTestMove(): void {
    // Quickly rotate U then U' so user immediately sees/hears the animation speed and sound
    if (this.cubeStateService.isAnimating()) return;
    this.cubeStateService.applyMove('U');
    setTimeout(() => {
      this.cubeStateService.applyMove("U'");
    }, 450);
  }
}
