import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { KeyboardShortcutsService } from './keyboard-shortcuts.service';
import { CubeStateService } from './cube-state.service';

describe('KeyboardShortcutsService', () => {
  let service: KeyboardShortcutsService;
  let cubeStateService: CubeStateService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(KeyboardShortcutsService);
    cubeStateService = TestBed.inject(CubeStateService);
  });

  it('executes face turns, inverse Shift+turns, undo (Z), and ignores form inputs', () => {
    const applySpy = vi.spyOn(cubeStateService, 'applyMove');
    const undoSpy = vi.spyOn(cubeStateService, 'undoLastMove');
    const closePanel = vi.fn();
    const toggleShortcuts = vi.fn();

    service.handleGlobalKeyDown(new KeyboardEvent('keydown', { key: 'r' }), null, {
      closePanel,
      toggleShortcuts,
    });
    expect(applySpy).toHaveBeenCalledWith('R');

    service.handleGlobalKeyDown(new KeyboardEvent('keydown', { key: 'u', shiftKey: true }), null, {
      closePanel,
      toggleShortcuts,
    });
    expect(applySpy).toHaveBeenCalledWith("U'");

    service.handleGlobalKeyDown(new KeyboardEvent('keydown', { key: 'z' }), null, {
      closePanel,
      toggleShortcuts,
    });
    expect(undoSpy).toHaveBeenCalledTimes(1);

    // Ignore events coming from input elements
    const inputEl = document.createElement('input');
    const inputEvent = new KeyboardEvent('keydown', { key: 'f' });
    Object.defineProperty(inputEvent, 'target', { value: inputEl });
    service.handleGlobalKeyDown(inputEvent, null, { closePanel, toggleShortcuts });
    expect(applySpy).toHaveBeenCalledTimes(2);
  });

  it('closes active panel on Escape and toggles shortcuts on ?', () => {
    const closePanel = vi.fn();
    const toggleShortcuts = vi.fn();

    service.handleGlobalKeyDown(new KeyboardEvent('keydown', { key: 'Escape' }), 'settings', {
      closePanel,
      toggleShortcuts,
    });
    expect(closePanel).toHaveBeenCalledTimes(1);

    service.handleGlobalKeyDown(new KeyboardEvent('keydown', { key: '?' }), null, {
      closePanel,
      toggleShortcuts,
    });
    expect(toggleShortcuts).toHaveBeenCalledTimes(1);
  });
});
