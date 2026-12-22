import { TestBed } from '@angular/core/testing';
import { LanguageService } from './language.service';
import { EN_TRANSLATIONS } from './en';
import { BG_TRANSLATIONS } from './bg';

function collectLeafEntries(obj: unknown, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {};
  if (typeof obj === 'string') {
    out[prefix] = obj;
    return out;
  }
  if (obj && typeof obj === 'object') {
    for (const [key, val] of Object.entries(obj)) {
      const nextKey = prefix ? `${prefix}.${key}` : key;
      Object.assign(out, collectLeafEntries(val, nextKey));
    }
  }
  return out;
}

function extractPlaceholders(str: string): string[] {
  const matches = str.match(/\{\{\s*\w+\s*\}\}/g) ?? [];
  return [...new Set(matches.map((m) => m.replace(/\s+/g, '')))].sort();
}

describe('LanguageService & i18n Dictionaries', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('provides synchronous EN dictionary, lazily loads BG, toggles, and syncs document lang', async () => {
    TestBed.configureTestingModule({});
    const service = TestBed.inject(LanguageService);

    service.setLanguage('en');
    TestBed.flushEffects();
    expect(service.t()).toEqual(EN_TRANSLATIONS);
    expect(document.documentElement.lang).toBe('en');

    service.setLanguage('bg');
    await service.ensureLanguageLoaded('bg');
    TestBed.flushEffects();

    expect(service.language()).toBe('bg');
    expect(service.t()).toEqual(BG_TRANSLATIONS);
    expect(document.documentElement.lang).toBe('bg');
    expect(localStorage.getItem('rubik_app_lang')).toBe('bg');

    service.toggleLanguage();
    TestBed.flushEffects();
    expect(service.language()).toBe('en');
    expect(document.documentElement.lang).toBe('en');
  });

  it('restores saved language during init()', async () => {
    localStorage.setItem('rubik_app_lang', 'bg');
    TestBed.configureTestingModule({});
    const service = TestBed.inject(LanguageService);
    await service.init();
    expect(service.language()).toBe('bg');
    expect(service.t()).toEqual(BG_TRANSLATIONS);
  });

  it('interpolates named placeholders cleanly via format()', () => {
    TestBed.configureTestingModule({});
    const service = TestBed.inject(LanguageService);
    expect(service.format('Step {{num}} of {{total}}', { num: 3, total: 8 })).toBe('Step 3 of 8');
    expect(service.format('Keep {{missing}} empty', {})).toBe('Keep  empty');
  });

  it('enforces 100% key parity, non-empty strings, and placeholder parity between EN and BG', () => {
    const enLeaves = collectLeafEntries(EN_TRANSLATIONS);
    const bgLeaves = collectLeafEntries(BG_TRANSLATIONS);

    const enKeys = Object.keys(enLeaves).sort();
    const bgKeys = Object.keys(bgLeaves).sort();
    expect(bgKeys).toEqual(enKeys);

    for (const key of enKeys) {
      expect(enLeaves[key].trim().length, `EN key "${key}" must be non-empty`).toBeGreaterThan(0);
      expect(bgLeaves[key].trim().length, `BG key "${key}" must be non-empty`).toBeGreaterThan(0);
      expect(extractPlaceholders(bgLeaves[key]), `Placeholder mismatch for key "${key}"`).toEqual(
        extractPlaceholders(enLeaves[key]),
      );
    }
  });
});
