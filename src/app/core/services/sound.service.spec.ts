import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { SoundService } from './sound.service';

describe('SoundService', () => {
  let service: SoundService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(SoundService);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('toggles and sets mute state persisted in localStorage', () => {
    expect(service.isMuted()).toBe(false);
    service.toggleMute();
    expect(service.isMuted()).toBe(true);
    expect(localStorage.getItem('rubik_sound_muted')).toBe('true');

    service.setMuted(false);
    expect(service.isMuted()).toBe(false);
    expect(localStorage.getItem('rubik_sound_muted')).toBe('false');
  });

  it('plays turn sounds and solved fanfare via Web Audio API and respects mute unless forced', () => {
    const startSpy = vi.fn();
    const stopSpy = vi.fn();
    const connectSpy = vi.fn();

    class MockAudioContext {
      state = 'running';
      sampleRate = 44100;
      currentTime = 0;
      destination = {};
      resume = vi.fn().mockResolvedValue(undefined);
      createOscillator = vi.fn(() => ({
        type: 'sine',
        frequency: {
          setValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: connectSpy,
        start: startSpy,
        stop: stopSpy,
      }));
      createGain = vi.fn(() => ({
        gain: {
          setValueAtTime: vi.fn(),
          linearRampToValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: connectSpy,
      }));
      createBuffer = vi.fn(() => ({
        getChannelData: () => new Float32Array(256),
      }));
      createBufferSource = vi.fn(() => ({
        buffer: null,
        connect: connectSpy,
        start: startSpy,
      }));
      createBiquadFilter = vi.fn(() => ({
        type: 'bandpass',
        frequency: { setValueAtTime: vi.fn() },
        Q: { setValueAtTime: vi.fn() },
        connect: connectSpy,
      }));
    }

    vi.stubGlobal('AudioContext', MockAudioContext);

    service.playTurnSound(false);
    service.playTurnSound(true);
    service.playSolvedFanfare();
    expect(startSpy).toHaveBeenCalled();

    startSpy.mockClear();
    service.setMuted(true);
    service.playTurnSound(false);
    service.playSolvedFanfare();
    expect(startSpy).not.toHaveBeenCalled();

    // forcePlay bypasses mute (used by settings audio test button)
    service.playTurnSound(false, true);
    expect(startSpy).toHaveBeenCalled();
  });
});
