import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, Router, TitleStrategy } from '@angular/router';
import { routes } from '../../app.routes';
import { LanguageService } from '../i18n/language.service';
import { PageTitleStrategy } from './page-title.strategy';

describe('PageTitleStrategy', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      providers: [provideRouter(routes), { provide: TitleStrategy, useClass: PageTitleStrategy }],
    }).compileComponents();
  });

  it('updates document title for each route and reacts live to language switches', async () => {
    const router = TestBed.inject(Router);
    const title = TestBed.inject(Title);
    const lang = TestBed.inject(LanguageService);

    lang.setLanguage('en');
    await router.navigateByUrl('/');
    TestBed.flushEffects();
    expect(title.getTitle()).toBe(lang.t().routes.home);

    await router.navigateByUrl('/settings');
    TestBed.flushEffects();
    expect(title.getTitle()).toBe(`${lang.t().routes.settings} | ${lang.t().brandTitle}`);

    await router.navigateByUrl('/solve');
    TestBed.flushEffects();
    expect(title.getTitle()).toBe(`${lang.t().routes.solve} | ${lang.t().brandTitle}`);

    lang.setLanguage('bg');
    await lang.ensureLanguageLoaded('bg');
    TestBed.flushEffects();
    expect(title.getTitle()).toBe(`${lang.t().routes.solve} | ${lang.t().brandTitle}`);
  });
});
