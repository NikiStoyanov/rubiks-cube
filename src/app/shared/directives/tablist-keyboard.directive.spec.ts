import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TablistKeyboardDirective } from './tablist-keyboard.directive';

@Component({
  imports: [TablistKeyboardDirective],
  template: `
    <div role="tablist" appTablistKeyboard>
      <button type="button" role="tab" (click)="selected.set(0)">Tab 1</button>
      <button type="button" role="tab" (click)="selected.set(1)">Tab 2</button>
      <button type="button" role="tab" (click)="selected.set(2)">Tab 3</button>
    </div>
  `,
})
class HostComponent {
  readonly selected = signal(0);
}

describe('TablistKeyboardDirective', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HostComponent],
    }).compileComponents();
  });

  it('cycles tabs with ArrowRight, ArrowLeft, Home, and End keys', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();

    const hostEl = fixture.nativeElement as HTMLElement;
    const tablist = hostEl.querySelector<HTMLElement>('[role="tablist"]')!;
    const tabs = Array.from(hostEl.querySelectorAll<HTMLButtonElement>('[role="tab"]'));

    tabs[0].focus();
    expect(document.activeElement).toBe(tabs[0]);

    // ArrowRight -> Tab 2
    tablist.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(document.activeElement).toBe(tabs[1]);
    expect(fixture.componentInstance.selected()).toBe(1);

    // End -> Tab 3
    tablist.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    expect(document.activeElement).toBe(tabs[2]);
    expect(fixture.componentInstance.selected()).toBe(2);

    // ArrowRight wraps -> Tab 1
    tablist.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(document.activeElement).toBe(tabs[0]);
    expect(fixture.componentInstance.selected()).toBe(0);

    // ArrowLeft wraps -> Tab 3
    tablist.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(document.activeElement).toBe(tabs[2]);
    expect(fixture.componentInstance.selected()).toBe(2);

    // Home -> Tab 1
    tablist.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    expect(document.activeElement).toBe(tabs[0]);
    expect(fixture.componentInstance.selected()).toBe(0);

    // Unrelated key does nothing
    tablist.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(fixture.componentInstance.selected()).toBe(0);
  });
});
