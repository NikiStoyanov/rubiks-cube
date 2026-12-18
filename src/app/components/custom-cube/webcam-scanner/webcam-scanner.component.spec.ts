import { ComponentFixture, TestBed } from '@angular/core/testing';
import { WebcamScannerComponent } from './webcam-scanner.component';
import { CubeStateService } from '../../../services/cube-state.service';
import { FACE_COLORS } from '../../../math/group-algebra';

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

  it('should create and start on Front (F) face step', () => {
    expect(component).toBeTruthy();
    expect(component.currentFace()).toBe('F');
    expect(component.scannedCount()).toBe(0);
  });

  it('accurately classifies standard Rubik RGB colors into U, D, F, B, L, R', () => {
    expect(component.classifyRubikColor(245, 245, 245)).toBe('D'); // White (D)
    expect(component.classifyRubikColor(235, 200, 15)).toBe('U');  // Yellow (U)
    expect(component.classifyRubikColor(30, 195, 85)).toBe('F');   // Green
    expect(component.classifyRubikColor(45, 115, 235)).toBe('B');  // Blue
    expect(component.classifyRubikColor(248, 120, 20)).toBe('L');  // Orange
    expect(component.classifyRubikColor(215, 30, 30)).toBe('R');   // Red
  });

  it('distinguishes Yellow (U) and White (D) under warm lighting, glare, and neon shades', () => {
    // Overexposed / glare-washed webcam yellow stickers
    expect(component.classifyRubikColor(250, 246, 175)).toBe('U');
    expect(component.classifyRubikColor(250, 248, 200)).toBe('U');
    // Neon / chartreuse speedcube yellow
    expect(component.classifyRubikColor(210, 238, 45)).toBe('U');
    // Warm-lit golden yellow
    expect(component.classifyRubikColor(234, 179, 8)).toBe('U');

    // Warm indoor bulb (2700K) on white sticker
    expect(component.classifyRubikColor(235, 212, 175)).toBe('D');
    // Shaded / greyish white sticker
    expect(component.classifyRubikColor(150, 155, 162)).toBe('D');
  });

  it('captures current face into CubeStateService.customNet and advances to next step', () => {
    // Tweak cell (0,0) on F face to 'U' (Yellow)
    component.selectCorrectionBrush('U');
    component.cyclePreviewCell(0, 0);
    expect(component.detectedGrid()[0][0]).toBe('U');

    component.captureCurrentFace();

    expect(cubeStateService.customNet().F[0][0].color).toBe(FACE_COLORS.U);
    expect(cubeStateService.customNet().F[1][1].color).toBe(FACE_COLORS.F);
    expect(component.scannedFaces().F).toBe(true);
    expect(component.currentFace()).toBe('R');
  });

  it('simulates full 6-face scan in demo mode', () => {
    component.simulateDemoScan();
    expect(component.allFacesScanned()).toBe(true);
    expect(component.scannedCount()).toBe(6);
  });

  it('distinguishes cool/daylight/screen-lit White (D) from Blue (B), including before D calibration', () => {
    // Cool white shades under daylight, cool LEDs, laptop screen glare, cyan AWB, and shadow
    expect(component.classifyRubikColor(185, 202, 240)).toBe('D');
    expect(component.classifyRubikColor(165, 185, 228)).toBe('D');
    expect(component.classifyRubikColor(150, 174, 218)).toBe('D');
    expect(component.classifyRubikColor(195, 212, 245)).toBe('D');
    expect(component.classifyRubikColor(170, 205, 225)).toBe('D');
    expect(component.classifyRubikColor(85, 96, 118)).toBe('D');

    // Genuine Blue stickers across studio, glare-washed, pastel, and dark lighting
    expect(component.classifyRubikColor(45, 115, 235)).toBe('B');
    expect(component.classifyRubikColor(120, 170, 245)).toBe('B');
    expect(component.classifyRubikColor(135, 185, 235)).toBe('B');
    expect(component.classifyRubikColor(20, 50, 125)).toBe('B');

    // Even when Blue (B) has been calibrated before White (D), bright cool White must not snap to B
    component.selectStep(2); // B
    component.lastCenterRgb.set({ r: 45, g: 115, b: 235 });
    component.calibrateCurrentCenter();
    expect(component.classifyRubikColor(185, 202, 240)).toBe('D');
    expect(component.classifyRubikColor(195, 212, 245)).toBe('D');
    expect(component.classifyRubikColor(45, 115, 235)).toBe('B');
  });

  it('stops camera on 6th captured face and persists single-sticker post-scan edits', () => {
    component.isCameraActive.set(true);
    for (let i = 0; i < 6; i++) {
      component.captureCurrentFace();
    }
    expect(component.allFacesScanned()).toBe(true);
    expect(component.isCameraActive()).toBe(false);

    // Select Front face and edit a single sticker while leaving neighbor stickers intact
    component.selectStep(0);
    const untouchedNeighbor = cubeStateService.customNet().F[0][1].color;
    component.activeCorrectionFace.set('R');
    component.cyclePreviewCell(0, 0);

    expect(component.detectedGrid()[0][0]).toBe('R');
    expect(cubeStateService.customNet().F[0][0].color).toBe(FACE_COLORS.R);
    expect(cubeStateService.customNet().F[0][1].color).toBe(untouchedNeighbor);

    // Cycling without an active correction swatch also saves single sticker immediately
    component.activeCorrectionFace.set(null);
    const prevCell = component.detectedGrid()[0][2];
    component.cyclePreviewCell(0, 2);
    const updatedCell = component.detectedGrid()[0][2];
    expect(updatedCell).not.toBe(prevCell);
    expect(cubeStateService.customNet().F[0][2].color).toBe(FACE_COLORS[updatedCell]);

    // External paint on 2D net / 3D cube syncs back into the scanner 3x3 preview
    cubeStateService.paintSticker('F', 2, 2, FACE_COLORS.L);
    expect(component.detectedGrid()[2][2]).toBe('L');
  });
});

