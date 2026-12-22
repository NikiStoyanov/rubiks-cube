import { Injectable, effect, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { LanguageService } from '../i18n/language.service';
import { type AppPage } from '../models/cube.models';

/**
 * Keeps the browser document `<title>` localized and synchronized with the active route
 * and language (WCAG 2.4.2 Page Titled).
 */
@Injectable({
  providedIn: 'root',
})
export class PageTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly languageService = inject(LanguageService);
  private readonly activeRouteKey = signal<AppPage>('home');

  constructor() {
    super();
    effect(() => {
      const tr = this.languageService.t();
      const pageKey = this.activeRouteKey();
      const pageTitle = tr.routes[pageKey];
      this.title.setTitle(pageKey === 'home' ? pageTitle : `${pageTitle} | ${tr.brandTitle}`);
    });
  }

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const rawKey = this.buildTitle(snapshot) as AppPage | undefined;
    const validKey: AppPage = rawKey && rawKey in this.languageService.t().routes ? rawKey : 'home';
    this.activeRouteKey.set(validKey);
  }
}
