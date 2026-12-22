import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AppFooterComponent } from './app-footer.component';
import { routes } from '../../app.routes';
import { LanguageService } from '../../core/i18n/language.service';

describe('AppFooterComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [AppFooterComponent],
      providers: [provideRouter(routes)],
    }).compileComponents();
  });

  it('renders full footer with 5 module links, Shortcuts & Settings links, and language switcher', () => {
    const fixture = TestBed.createComponent(AppFooterComponent);
    const lang = TestBed.inject(LanguageService);
    lang.setLanguage('en');
    fixture.componentRef.setInput('compact', false);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('footer.app-footer')?.classList.contains('compact')).toBe(false);
    expect(el.querySelectorAll('a.footer-nav-link').length).toBe(5);

    const toolHrefs = Array.from(el.querySelectorAll('a.footer-tool-btn')).map((a) =>
      a.getAttribute('href'),
    );
    expect(toolHrefs).toEqual(['/shortcuts', '/settings']);

    el.querySelector<HTMLButtonElement>('button.footer-tool-btn')!.click();
    expect(lang.language()).toBe('bg');
  });

  it('renders compact footer mode on non-home workspace pages', () => {
    const fixture = TestBed.createComponent(AppFooterComponent);
    fixture.componentRef.setInput('compact', true);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('footer.app-footer')?.classList.contains('compact')).toBe(true);
    expect(el.querySelectorAll('a.footer-compact-link').length).toBe(5);
    expect(el.querySelectorAll('.footer-chip-btn').length).toBe(2);
    expect(el.querySelector('a.footer-chip-btn')?.getAttribute('href')).toBe('/settings');
  });
});
