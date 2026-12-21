import { Injectable, inject } from '@angular/core';
import { CubeStateService } from './cube-state.service';
import { StandardMove, WorkspacePanel } from '../types/cube';

const VALID_MOVE_KEYS = new Set(['R', 'L', 'U', 'D', 'F', 'B', 'M', 'E', 'S']);

export interface ShortcutHandlers {
  closePanel: () => void;
  toggleShortcuts: () => void;
}

/**
 * Handles global keyboard shortcuts for cube turns, undo, escape-to-close, and hotkey modal toggle.
 */
@Injectable({
  providedIn: 'root',
})
export class KeyboardShortcutsService {
  private readonly cubeStateService = inject(CubeStateService);

  handleGlobalKeyDown(
    event: KeyboardEvent,
    activePanel: WorkspacePanel | null,
    handlers: ShortcutHandlers,
  ): void {
    const target = event.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable)
    ) {
      return;
    }

    if (event.key === 'Escape' && activePanel) {
      handlers.closePanel();
      return;
    }

    if (event.key === '?' || (event.shiftKey && event.key === '/')) {
      event.preventDefault();
      handlers.toggleShortcuts();
      return;
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      this.cubeStateService.undoLastMove();
      return;
    }

    if (!event.ctrlKey && !event.altKey && !event.metaKey) {
      if (event.key.toLowerCase() === 'z') {
        event.preventDefault();
        this.cubeStateService.undoLastMove();
        return;
      }

      const keyUpper = event.key.toUpperCase();
      if (VALID_MOVE_KEYS.has(keyUpper)) {
        event.preventDefault();
        if (this.cubeStateService.isAnimating()) return;
        const move = event.shiftKey ? `${keyUpper}'` : keyUpper;
        this.cubeStateService.applyMove(move as StandardMove);
      }
    }
  }
}
