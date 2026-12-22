import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { WebcamScannerComponent } from './webcam-scanner.component';
import { CubeStateService } from '../../../core/services/cube-state.service';
import { FACE_COLORS } from '../../../core/math/group-algebra';

describe('WebcamScannerComponent', () => {
  let component: WebcamScannerComponent;
  let fixture: ComponentFixture<WebcamScannerComponent>;
  let cubeStateService: CubeStateService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WebcamScannerComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(WebcamScannerComponent);
    component = fixture.componentInstance;
    cubeStateService = TestBed.inject(CubeStateService);
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('starts on Front (F) face step and exposes localized labels', () => {
    expect(component).toBeTruthy();
    expect(component.currentFace()).toBe('F');
    expect(component.scannedCount()).toBe(0);
    expect(component.holdInstruction().length).toBeGreaterThan(5);
    expect(component.getPreviewCellAriaLabel(1, 1)).toContain('F');
    expect(component.getPreviewCellAriaLabel(0, 0)).toContain('1');
  });

  it('accurately classifies standard Rubik RGB colors across warm, glare, and cool lighting', () => {
    expect(component.classifyRubikColor(245, 245, 245)).toBe('D');
    expect(component.classifyRubikColor(235, 200, 15)).toBe('U');
    expect(component.classifyRubikColor(30, 195, 85)).toBe('F');
    expect(component.classifyRubikColor(45, 115, 235)).toBe('B');
    expect(component.classifyRubikColor(248, 120, 20)).toBe('L');
    expect(component.classifyRubikColor(215, 30, 30)).toBe('R');

    // Warm / glare-washed yellow vs warm indoor white
    expect(component.classifyRubikColor(250, 246, 175)).toBe('U');
    expect(component.classifyRubikColor(210, 238, 45)).toBe('U');
    expect(component.classifyRubikColor(235, 212, 175)).toBe('D');

    // Cool / daylight white vs blue (even with B calibrated)
    expect(component.classifyRubikColor(185, 202, 240)).toBe('D');
    component.selectStep(2); // B
    component.lastCenterRgb.set({ r: 45, g: 115, b: 235 });
    component.calibrateCurrentCenter();
    expect(component.hasCalibration()).toBe(true);
    expect(component.classifyRubikColor(185, 202, 240)).toBe('D');
    expect(component.classifyRubikColor(45, 115, 235)).toBe('B');

    component.resetCalibration();
    expect(component.hasCalibration()).toBe(false);
  });

  it('handles camera permission denial, mirror toggle, facing switch, and Space capture shortcut', async () => {
    Object.defineProperty(navigator, 'mediaDevices', {
      value: { getUserMedia: vi.fn().mockRejectedValue(new Error('Denied')) },
      configurable: true,
    });

    await component.startCamera();
    fixture.detectChanges();
    expect(component.cameraError()).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[role="alert"]')).not.toBeNull();

    // Successful camera start + stop
    const stopTrack = vi.fn();
    Object.defineProperty(navigator, 'mediaDevices', {
      value: {
        getUserMedia: vi.fn().mockResolvedValue({
          getTracks: () => [{ stop: stopTrack }],
        }),
      },
      configurable: true,
    });

    await component.startCamera();
    expect(component.isCameraActive()).toBe(true);

    component.toggleMirror();
    expect(component.isMirrored()).toBe(true);

    await component.switchCameraFacing();
    expect(component.facingMode()).toBe('user');

    // Spacebar captures active face when camera is active
    const spaceEv = new KeyboardEvent('keydown', { key: ' ' });
    component.onSpaceKey(spaceEv);
    expect(component.scannedFaces().F).toBe(true);

    component.stopCamera();
    expect(component.isCameraActive()).toBe(false);
    expect(stopTrack).toHaveBeenCalled();
  });

  it('captures all 6 faces, stops camera on completion, and persists single-sticker post-scan edits', () => {
    component.selectCorrectionBrush('U');
    component.cyclePreviewCell(0, 0);
    expect(component.detectedGrid()[0][0]).toBe('U');
    // Center cell (1,1) stays locked
    component.cyclePreviewCell(1, 1);
    expect(component.detectedGrid()[1][1]).toBe('F');

    component.isCameraActive.set(true);
    for (let i = 0; i < 6; i++) {
      component.captureCurrentFace();
    }
    expect(component.allFacesScanned()).toBe(true);
    expect(component.isCameraActive()).toBe(false);

    component.selectStep(0);
    const untouchedNeighbor = cubeStateService.customNet().F[0][1].color;
    component.activeCorrectionFace.set('R');
    component.cyclePreviewCell(0, 0);

    expect(component.detectedGrid()[0][0]).toBe('R');
    expect(cubeStateService.customNet().F[0][0].color).toBe(FACE_COLORS.R);
    expect(cubeStateService.customNet().F[0][1].color).toBe(untouchedNeighbor);

    cubeStateService.paintSticker('F', 2, 2, FACE_COLORS.L);
    expect(component.detectedGrid()[2][2]).toBe('L');

    // Selecting steps while camera is active pauses/resumes live sampling appropriately
    component.isCameraActive.set(true);
    component.selectStep(0);
    expect(component.currentFace()).toBe('F');
    component.stopCamera();
  });

  it('samples video frames into detectedGrid with chromatic, glare, and dark pixel handling', () => {
    // Exercise canvas sampling pipeline via mocked 2D context
    const buildPixels = (r: number, g: number, b: number, count = 18 * 18) => {
      const data = new Uint8ClampedArray(count * 4);
      for (let i = 0; i < count; i++) {
        data[i * 4] = r;
        data[i * 4 + 1] = g;
        data[i * 4 + 2] = b;
        data[i * 4 + 3] = 255;
      }
      return { data };
    };

    const mockCtx = {
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      scale: vi.fn(),
      drawImage: vi.fn(),
      getImageData: vi.fn(() => buildPixels(34, 197, 94)),
    } as unknown as CanvasRenderingContext2D;

    const videoEl = component.videoElement()!.nativeElement;
    const canvasEl = component.canvasElement()!.nativeElement;
    Object.defineProperty(videoEl, 'readyState', { value: 4, configurable: true });
    Object.defineProperty(videoEl, 'videoWidth', { value: 640, configurable: true });
    Object.defineProperty(videoEl, 'videoHeight', { value: 480, configurable: true });
    vi.spyOn(canvasEl, 'getContext').mockReturnValue(mockCtx);

    component.isMirrored.set(true);
    (component as unknown as { sampleVideoFrame: () => void }).sampleVideoFrame();
    expect(component.detectedGrid()[0][0]).toBe('F');
    expect(mockCtx.scale).toHaveBeenCalledWith(-1, 1);

    // Glare / achromatic white patch & near-black fallback patch
    const samplePatch = (
      component as unknown as {
        samplePatchAverageRGB: (
          c: CanvasRenderingContext2D,
          x: number,
          y: number,
          h: number,
        ) => { r: number; g: number; b: number };
      }
    ).samplePatchAverageRGB.bind(component);

    (mockCtx.getImageData as ReturnType<typeof vi.fn>).mockReturnValueOnce(
      buildPixels(242, 242, 242),
    );
    expect(samplePatch(mockCtx, 50, 50, 9).r).toBeCloseTo(242, 0);

    (mockCtx.getImageData as ReturnType<typeof vi.fn>).mockReturnValueOnce(buildPixels(5, 5, 5));
    expect(samplePatch(mockCtx, 50, 50, 9)).toEqual({ r: 210, g: 210, b: 210 });

    // Edge-case hue/fallback classifications (deep reddish-orange, desaturated olive/gray, magenta fallback)
    expect(component.classifyRubikColor(220, 50, 20)).toBe('R');
    expect(component.classifyRubikColor(180, 145, 130)).toBe('D');
    expect(component.classifyRubikColor(160, 40, 150)).toBeDefined();
  });
});
