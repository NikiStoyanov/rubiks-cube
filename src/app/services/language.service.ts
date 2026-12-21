import { Injectable, computed, signal } from '@angular/core';
import { EN_TRANSLATIONS, type Language, type Translations } from '../i18n/translations';

@Injectable({
  providedIn: 'root',
})
export class LanguageService {
  private readonly defaultLang: Language = (() => {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = localStorage.getItem('rubik_app_lang');
      if (saved === 'bg' || saved === 'en') return saved;
      if (navigator.language?.toLowerCase().startsWith('bg')) return 'bg';
    }
    return 'en';
  })();

  private readonly loadedDictionaries = signal<Partial<Record<Language, Translations>>>({
    en: EN_TRANSLATIONS,
  });
  private bgLoadPromise: Promise<void> | null = null;

  readonly language = signal<Language>(this.defaultLang);
  readonly t = computed<Translations>(
    () => this.loadedDictionaries()[this.language()] ?? EN_TRANSLATIONS,
  );

  constructor() {
    if (this.defaultLang === 'bg') {
      void this.ensureLanguageLoaded('bg');
    }
  }

  init(): Promise<void> {
    return this.ensureLanguageLoaded(this.language());
  }

  async ensureLanguageLoaded(lang: Language): Promise<void> {
    if (lang === 'en' || this.loadedDictionaries().bg) {
      return;
    }
    if (!this.bgLoadPromise) {
      this.bgLoadPromise = import('../i18n/bg')
        .then((mod) => {
          this.loadedDictionaries.update((prev) => ({
            ...prev,
            bg: mod.BG_TRANSLATIONS,
          }));
        })
        .catch(() => {
          this.bgLoadPromise = null;
        });
    }
    await this.bgLoadPromise;
  }

  setLanguage(lang: Language): void {
    this.language.set(lang);
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.setItem('rubik_app_lang', lang);
    }
    void this.ensureLanguageLoaded(lang);
  }

  toggleLanguage(): void {
    this.setLanguage(this.language() === 'en' ? 'bg' : 'en');
  }
}
