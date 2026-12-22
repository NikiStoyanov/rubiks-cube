import { Injectable, computed, inject } from '@angular/core';
import { LanguageService } from '../i18n/language.service';

@Injectable({
  providedIn: 'root',
})
export class ShareService {
  private readonly languageService = inject(LanguageService);

  readonly canNativeShare = computed<boolean>(
    () => typeof navigator !== 'undefined' && typeof navigator.share === 'function',
  );

  async copyToClipboard(text: string): Promise<boolean> {
    if (!text) return false;

    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        return this.fallbackCopyText(text);
      }
    }
    return this.fallbackCopyText(text);
  }

  private fallbackCopyText(text: string): boolean {
    if (typeof document === 'undefined') return false;
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.opacity = '0';
    document.body.appendChild(textArea);
    textArea.select();
    let success: boolean;
    try {
      success = document.execCommand('copy');
    } catch {
      success = false;
    }
    document.body.removeChild(textArea);
    return success;
  }

  async shareViaNative(url: string): Promise<void> {
    if (!this.canNativeShare()) return;
    const tr = this.languageService.t();
    try {
      await navigator.share({
        title: tr.shareNativeTitle,
        text: tr.shareNativeText,
        url,
      });
    } catch {
      // User cancelled or share failed
    }
  }

  getWhatsAppShareUrl(url: string): string {
    const text = this.languageService.format(this.languageService.t().shareWhatsAppTextTemplate, {
      url,
    });
    return `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
  }

  getTelegramShareUrl(url: string): string {
    const text = this.languageService.t().shareTelegramText;
    return `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
  }

  getXShareUrl(url: string): string {
    const text = this.languageService.t().shareXText;
    return `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
  }
}
