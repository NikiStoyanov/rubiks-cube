import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ShareService } from './share.service';
import { LanguageService } from '../i18n/language.service';

describe('ShareService', () => {
  let service: ShareService;
  let languageService: LanguageService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(ShareService);
    languageService = TestBed.inject(LanguageService);
    languageService.setLanguage('en');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('builds encoded WhatsApp, Telegram, and X share URLs using localized text', async () => {
    const url = 'https://example.com/?moves=R_U';
    expect(service.getWhatsAppShareUrl(url)).toContain('https://api.whatsapp.com/send?text=');
    expect(service.getWhatsAppShareUrl(url)).toContain(encodeURIComponent(url));

    expect(service.getTelegramShareUrl(url)).toContain('https://t.me/share/url?url=');
    expect(service.getXShareUrl(url)).toContain('https://twitter.com/intent/tweet?url=');
    expect(service.getXShareUrl(url)).toContain('&text=');

    languageService.setLanguage('bg');
    await languageService.ensureLanguageLoaded('bg');
    expect(decodeURIComponent(service.getTelegramShareUrl(url)).toLowerCase()).toContain('кубче');
  });

  it('copies text using navigator.clipboard when available and falls back safely otherwise', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    await service.copyToClipboard('test-payload');
    expect(writeText).toHaveBeenCalledWith('test-payload');

    // Fallback when clipboard throws
    writeText.mockRejectedValueOnce(new Error('denied'));
    const execCommand = vi.fn();
    Object.defineProperty(document, 'execCommand', { value: execCommand, configurable: true });

    await service.copyToClipboard('fallback-payload');
    expect(execCommand).toHaveBeenCalledWith('copy');
  });

  it('invokes navigator.share when supported and resolves gracefully on cancellation', async () => {
    const shareFn = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', { value: shareFn, configurable: true });
    expect(service.canNativeShare()).toBe(true);

    await service.shareViaNative('https://example.com');
    expect(shareFn).toHaveBeenCalledTimes(1);

    shareFn.mockRejectedValueOnce(new Error('AbortError'));
    await expect(service.shareViaNative('https://example.com')).resolves.toBeUndefined();
  });
});
