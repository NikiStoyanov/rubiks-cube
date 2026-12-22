import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AppHeaderComponent } from './app-header.component';
import { routes } from '../../app.routes';
import { LanguageService } from '../../core/i18n/language.service';

describe('AppHeaderComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [AppHeaderComponent],
      providers: [provideRouter(routes)],
    }).compileComponents();
  });

  it('renders 5 core nav tabs and Shortcuts/Settings links, with NO Share or Solve links in header', () => {
    const fixture = TestBed.createComponent(AppHeaderComponent);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const desktopTabs = el.querySelectorAll('nav.desktop-nav a.nav-tab');
    const mobileTabs = el.querySelectorAll('nav.mobile-tab-bar a.mobile-tab-link');
    expect(desktopTabs.length).toBe(5);
    expect(mobileTabs.length).toBe(5);

    const allHrefs = Array.from(el.querySelectorAll('a')).map((a) => a.getAttribute('href'));
    expect(allHrefs).toContain('/shortcuts');
    expect(allHrefs).toContain('/settings');
    expect(allHrefs).not.toContain('/share');
    expect(allHrefs).not.toContain('/solve');
  });

  it('updates header navigation labels reactively when language switches', async () => {
    const fixture = TestBed.createComponent(AppHeaderComponent);
    const lang = TestBed.inject(LanguageService);
    lang.setLanguage('en');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.brand-title')?.textContent?.trim()).toContain("Rubik's Cube");

    lang.setLanguage('bg');
    await lang.ensureLanguageLoaded('bg');
    fixture.detectChanges();
    expect(el.querySelector('.brand-title')?.textContent?.trim()).toBe('ЗавъртиГо');
  });
});
