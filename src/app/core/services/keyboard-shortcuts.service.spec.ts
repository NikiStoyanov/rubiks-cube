import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { KeyboardShortcutsService } from './keyboard-shortcuts.service';
import { CubeStateService } from './cube-state.service';

describe('KeyboardShortcutsService', () => {
  let service: KeyboardShortcutsService;
  let cubeStateService: CubeStateService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(KeyboardShortcutsService);
    cubeStateService = TestBed.inject(CubeStateService);
  });

  it('executes face turns, slice turns, inverse Shift+turns, undo, and opens shortcuts on ?', () => {
    const applySpy = vi.spyOn(cubeStateService, 'applyMove');
    const undoSpy = vi.spyOn(cubeStateService, 'undoLastMove');
    const openShortcuts = vi.fn();

    service.handleGlobalKeyDown(new KeyboardEvent('keydown', { key: 'r' }), { openShortcuts });
    expect(applySpy).toHaveBeenCalledWith('R');

    service.handleGlobalKeyDown(new KeyboardEvent('keydown', { key: 'u', shiftKey: true }), {
      openShortcuts,
    });
    expect(applySpy).toHaveBeenCalledWith("U'");

    service.handleGlobalKeyDown(new KeyboardEvent('keydown', { key: 'm' }), { openShortcuts });
    expect(applySpy).toHaveBeenCalledWith('M');

    service.handleGlobalKeyDown(new KeyboardEvent('keydown', { key: 'z' }), { openShortcuts });
    expect(undoSpy).toHaveBeenCalledTimes(1);

    service.handleGlobalKeyDown(new KeyboardEvent('keydown', { key: '?' }), { openShortcuts });
    expect(openShortcuts).toHaveBeenCalledTimes(1);
  });

  it('ignores shortcuts inside form inputs, contenteditable elements, and while animating', () => {
    const applySpy = vi.spyOn(cubeStateService, 'applyMove');
    const openShortcuts = vi.fn();

    const inputEl = document.createElement('input');
    const inputEv = new KeyboardEvent('keydown', { key: 'f' });
    Object.defineProperty(inputEv, 'target', { value: inputEl });
    service.handleGlobalKeyDown(inputEv, { openShortcuts });
    expect(applySpy).not.toHaveBeenCalled();

    const editable = document.createElement('div');
    editable.contentEditable = 'true';
    Object.defineProperty(editable, 'isContentEditable', { value: true });
    const editEv = new KeyboardEvent('keydown', { key: 'r' });
    Object.defineProperty(editEv, 'target', { value: editable });
    service.handleGlobalKeyDown(editEv, { openShortcuts });
    expect(applySpy).not.toHaveBeenCalled();

    cubeStateService.setIsAnimating(true);
    service.handleGlobalKeyDown(new KeyboardEvent('keydown', { key: 'r' }), { openShortcuts });
    expect(applySpy).not.toHaveBeenCalled();
  });

  it('respects shortcutsEnabled = false for single-char keys while still allowing Ctrl+Z (WCAG 2.1.4)', () => {
    const applySpy = vi.spyOn(cubeStateService, 'applyMove');
    const undoSpy = vi.spyOn(cubeStateService, 'undoLastMove');
    const openShortcuts = vi.fn();

    cubeStateService.setShortcutsEnabled(false);

    service.handleGlobalKeyDown(new KeyboardEvent('keydown', { key: 'r' }), { openShortcuts });
    service.handleGlobalKeyDown(new KeyboardEvent('keydown', { key: '?' }), { openShortcuts });
    service.handleGlobalKeyDown(new KeyboardEvent('keydown', { key: 'z' }), { openShortcuts });
    expect(applySpy).not.toHaveBeenCalled();
    expect(openShortcuts).not.toHaveBeenCalled();
    expect(undoSpy).not.toHaveBeenCalled();

    // Modified Ctrl+Z still works even when single-character shortcuts are disabled
    service.handleGlobalKeyDown(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true }), {
      openShortcuts,
    });
    expect(undoSpy).toHaveBeenCalledTimes(1);
  });
});
