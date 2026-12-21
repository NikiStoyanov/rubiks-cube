import { TestBed } from '@angular/core/testing';
import { LanguageService } from './language.service';
import { EN_TRANSLATIONS } from '../i18n/translations';
import { BG_TRANSLATIONS } from '../i18n/bg';

describe('LanguageService', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('provides synchronous EN dictionary immediately and lazily loads BG translations', async () => {
    TestBed.configureTestingModule({});
    const service = TestBed.inject(LanguageService);

    service.setLanguage('en');
    expect(service.t()).toEqual(EN_TRANSLATIONS);

    service.setLanguage('bg');
    await service.ensureLanguageLoaded('bg');

    expect(service.language()).toBe('bg');
    expect(service.t()).toEqual(BG_TRANSLATIONS);
  });
});
