import { Directive, ElementRef, inject } from '@angular/core';

/**
 * Implements WAI-ARIA Authoring Practices keyboard navigation for `[role="tablist"]` containers:
 * ArrowLeft / ArrowRight cycle focus & activate tabs circularly; Home / End jump to first / last tab.
 */
@Directive({
  selector: '[appTablistKeyboard]',
  host: {
    '(keydown)': 'onKeyDown($event)',
  },
})
export class TablistKeyboardDirective {
  private readonly elementRef: ElementRef<HTMLElement> = inject(ElementRef);

  onKeyDown(event: KeyboardEvent): void {
    const key = event.key;
    if (key !== 'ArrowRight' && key !== 'ArrowLeft' && key !== 'Home' && key !== 'End') {
      return;
    }

    const tabs = Array.from(
      this.elementRef.nativeElement.querySelectorAll<HTMLButtonElement>(
        '[role="tab"]:not([disabled])',
      ),
    );
    if (tabs.length === 0) return;

    const activeEl = document.activeElement as HTMLButtonElement | null;
    const currentIndex = activeEl ? tabs.indexOf(activeEl) : -1;
    if (currentIndex === -1) return;

    let nextIndex = currentIndex;
    if (key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % tabs.length;
    } else if (key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    } else if (key === 'Home') {
      nextIndex = 0;
    } else if (key === 'End') {
      nextIndex = tabs.length - 1;
    }

    event.preventDefault();
    const nextTab = tabs[nextIndex];
    nextTab.focus();
    nextTab.click();
  }
}
