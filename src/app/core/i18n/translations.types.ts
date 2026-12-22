import {
  type AlgorithmPresetId,
  type FaceName,
  type SubgroupId,
  type TutorialStepId,
} from '../models/cube.models';

export type Language = 'en' | 'bg';

export type MoveCatalogCode =
  | 'R'
  | "R'"
  | 'R2'
  | 'L'
  | "L'"
  | 'L2'
  | 'U'
  | "U'"
  | 'U2'
  | 'D'
  | "D'"
  | 'D2'
  | 'F'
  | "F'"
  | 'F2'
  | 'B'
  | "B'"
  | 'B2'
  | 'M'
  | "M'"
  | 'E'
  | "E'"
  | 'S'
  | "S'";

export type TutorialMoveCode =
  | 'R'
  | "R'"
  | 'U'
  | "U'"
  | 'F'
  | "F'"
  | 'L'
  | "L'"
  | 'D'
  | "D'"
  | 'B'
  | "B'"
  | 'R2'
  | 'U2'
  | 'F2'
  | 'D2'
  | 'L2'
  | 'B2';

export interface TutorialCaseTranslation {
  name: string;
  badge: string;
  when: string;
  actionSummary: string;
  description: string;
}

export interface TutorialStepTranslation {
  title: string;
  subtitle: string;
  goal: string;
  algorithmName: string;
  mathExplanation: string;
  tips: string;
  cases: Record<string, TutorialCaseTranslation>;
}

export interface SolverStageTranslation {
  shortName: string;
  name: string;
  goal: string;
  explanation: string;
  alreadySolvedExplanation: string;
}

export interface Translations {
  // 0. Document & Accessibility Labels
  skipToContent: string;
  routes: {
    home: string;
    tutorial: string;
    custom: string;
    math: string;
    validator: string;
    solve: string;
    share: string;
    settings: string;
    shortcuts: string;
  };
  aria: {
    mainNav: string;
    mobileNav: string;
    footerNav: string;
    brandLogoAlt: string;
    cubeStageRegion: string;
    viewModeGroup: string;
    paintPalette: string;
    paintSwatchTemplate: string;
    historyTape: string;
    speedSlider: string;
    explodeSlider: string;
    bgFlag: string;
    gbFlag: string;
    selectFrontFace: string;
    rotateTopLayer: string;
    solveStagesTablist: string;
    mathTabsTablist: string;
    commutatorModeTablist: string;
    cycleFilterTablist: string;
    cycleScopeTablist: string;
    moveCategoriesGroup: string;
    swapOpsBtn: string;
    solveProgress: string;
    orderProgress: string;
    stateValidatorSection: string;
    previewCellTemplate: string;
    lockedCenterTemplate: string;
    cosetTileTemplate: string;
    parityEqual: string;
    parityMismatch: string;
    moveVisualTemplate: string;
    stepVisualTemplate: string;
    movePreviewCardTemplate: string;
  };

  // 1. Header & Footer
  brandTitle: string;
  pageHome: string;
  pageTutorial: string;
  pageCustomCube: string;
  pageMath: string;
  pageValidator: string;
  solveBtn: string;
  shareBtn: string;
  shortcutsHelpBtn: string;
  settingsBtn: string;
  footerTagline: string;
  footerModulesHeading: string;
  footerToolsHeading: string;
  footerLangBtn: string;
  footerLangChip: string;
  footerStackNote: string;

  // 2. Home & Visual Moves Guide
  heroBadge1: string;
  heroBadge3: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCtaTutorial: string;
  heroCtaCustom: string;
  heroStat1Lbl: string;
  heroStat2Lbl: string;
  heroStat3Lbl: string;
  guideHoldSectionTitle: string;
  guideMovesSectionTitle: string;
  guideHold1Title: string;
  guideHold1Desc: string;
  guideHold2Title: string;
  guideHold2Desc: string;
  guideHold3Title: string;
  guideHold3Desc: string;
  guideClockCwCode: string;
  guideClockCwCaption: string;
  guideClockCcwCode: string;
  guideClockCcwCaption: string;
  guideCatAll: string;
  guideCatBasic: string;
  guideCatDouble: string;
  guideCatSlice: string;
  moveCatalog: Record<MoveCatalogCode, string>;

  // 3. Shared 3D / 2D Cube Stage & Controls
  paint3DBtn: string;
  resetCameraTitle: string;
  paint3DBrushPrefix: string;
  customResetSolvedBtn: string;
  customClearBlankBtn: string;
  paint3DInstruction: string;
  closePaintBtn: string;
  canvasInstructions: string;
  net2DTitle: string;
  activeSelection: string;
  clickInstruction: string;
  clickNetInstruction: string;
  scrambleBtn: string;
  identityBtn: string;
  generatorsHeading: string;
  generatorsSub: string;
  sliceHeading: string;
  undoBtn: string;
  redoBtn: string;
  redoTooltip: string;
  historyEmptyHint: string;
  totalMovesTooltip: string;
  cwLabel: string;
  ccwLabel: string;
  doubleTurnLabel: string;
  pieceTypeCorner: string;
  pieceTypeEdge: string;
  pieceTypeCenter: string;
  clickToPaintTemplate: string;
  pieceTooltipTemplate: string;
  centerTooltipTemplate: string;
  faces: Record<
    FaceName,
    {
      short: string;
      withCode: string;
      colorName: string;
      scanLabel: string;
    }
  >;

  // 4. Tutorial Academy (/tutorial)
  tutorialOrientationTitle: string;
  tutorialGuideTitle: string;
  tutorialStepObjective: string;
  tutorialCaseCompareTitle: string;
  tutorialSelectedCaseBadge: string;
  tutorialWhenToUse: string;
  tutorialNoMovesBadge: string;
  tutorialMnemonicTitle: string;
  tutorialPracticeTitle: string;
  tutorialPracticeBtn: string;
  tutorialSwitchToPlayerBtn: string;
  tutorialHintBtn: string;
  tutorialReloadCaseBtn: string;
  tutorialMathBasis: string;
  tutorialPrevBtn: string;
  tutorialNextBtn: string;
  tutorialCasesCountTemplate: string;
  tutorialFrontFaceLabel: string;
  tutorialTopLayerLabel: string;
  tutorialCaseFallbackTemplate: string;
  tutorialNextUpcomingLabel: string;
  tutorialSolvedHeading: string;
  tutorialSolvedSub: string;
  tutorialExpectedNextLabel: string;
  tutorialDoneBadge: string;
  tutorialUndoMoveBtn: string;
  tutorialExecuting3D: string;
  tutorialExecuteFullBtn: string;
  tutorialTipPrefix: string;
  tutorialSetupPrefixTemplate: string;
  tutorialSetupFeedback: string;
  tutorialManualSuccessAll: string;
  tutorialManualCorrectTemplate: string;
  tutorialManualWrongTemplate: string;
  tutorialOtherMoveFallback: string;
  tutorialMoveDoneName: string;
  tutorialMoveDoneAction: string;
  tutorialMoveFallbackActionTemplate: string;
  tutorialMoveDetails: Record<TutorialMoveCode, { name: string; action: string }>;
  tutorialSteps: Record<TutorialStepId, TutorialStepTranslation>;
  tutorialMnemonics: {
    firstLayerTitle: string;
    firstLayerDesc: string;
    secondLayerLeftTitleTemplate: string;
    secondLayerRightTitleTemplate: string;
    secondLayerDesc: string;
    yellowCrossTitleTemplate: string;
    yellowCrossDescTemplate: string;
    yellowFaceTitleTemplate: string;
    yellowFaceDescTemplate: string;
    positionCornersDescTemplate: string;
    finalEdgesDesc: string;
  };

  // 5. My Cube & Webcam Scanner (/custom)
  customValidTitle: string;
  customInvalidTitle: string;
  customFooterUnsolvable: string;
  customInvCornerTwist: string;
  customInvEdgeFlip: string;
  customInvParity: string;
  customMoreErrorsTemplate: string;
  validationErrors: {
    missingFace: string;
    invalidColorCount: string;
    cornerUnidentified: string;
    cornerDuplicateColors: string;
    cornerImpossibleColors: string;
    cornerMirrored: string;
    cornerDuplicatePiece: string;
    edgeUnidentified: string;
    edgeDuplicateColors: string;
    edgeImpossibleColors: string;
    edgeDuplicatePiece: string;
  };
  camTitle: string;
  camStartBtn: string;
  camMirrorBtn: string;
  camSwitchCameraBtn: string;
  camStopBtn: string;
  camScannedFaces: string;
  camViewInNetBtn: string;
  camAllScannedTitle: string;
  camAllScannedDesc: string;
  camErrorPermission: string;
  camIdlePrompt: string;
  camCurrentFaceLabel: string;
  camHoldInstructions: Record<FaceName, string>;
  camCenterMatchOk: string;
  camCenterMatchWarn: string;
  camCalibrateBtn: string;
  camResetCalibrationBtn: string;
  camCaptureBtn: string;
  camLivePreviewTitle: string;
  camLivePreviewHint: string;
  camCalibrateHint: string;

  // 6. Math Concepts (/math)
  tabOrbit: string;
  tabStabilizer: string;
  tabCycles: string;
  tabCommutator: string;
  tabOrder: string;
  tabSubgroups: string;
  tryThisLabel: string;

  // 6.1 Orbit
  orbitTitle: string;
  orbitSubtitle: string;
  targetSetLabel: string;
  cornersSet: string;
  edgesSet: string;
  actingSubgroupLabel: string;
  choosePieceLabel: string;
  selectedLabel: string;
  orbitCalloutTitle: string;
  orbitCalloutDesc: string;
  orbitCalloutStep1: string;
  orbitCalloutStep2: string;
  orbitElements: string;
  transitiveAction: string;
  intransitiveAction: string;
  orbitStabilizerTheoremTitle: string;
  orbitTheoremLine1Prefix: string;
  orbitTheoremLine1Mid: string;
  orbitTheoremLine2Prefix: string;

  // 6.2 Stabilizer
  stabilizerTitle: string;
  stabilizerSubtitle: string;
  fixedPointsTag: string;
  generatorMembership: string;
  clickToTest: string;
  posStabilizerIndex: string;
  posStabDesc: string;
  orientedStabTitle: string;
  orientedStabDesc: string;
  stabCalloutTitle: string;
  stabCalloutDesc: string;
  stabCalloutStep1: string;
  stabCalloutStep2: string;
  stabFixesTooltip: string;
  stabTwistsTooltip: string;
  stabMovesTooltip: string;

  // 6.3 Cycles
  cyclesTitle: string;
  cyclesSubtitle: string;
  hideVectors: string;
  showVectors: string;
  cornerPermutation: string;
  edgePermutation: string;
  cycleCount: string;
  identityCycle: string;
  parityLabel: string;
  elementOrderLabel: string;
  fixedCornersCount: string;
  fixedEdgesCount: string;
  cycleCalloutTitle: string;
  cycleCalloutDesc: string;
  cycleCalloutStep1: string;
  cycleCalloutStep2: string;
  cycleFilterAll: string;
  cycleFilterCorners: string;
  cycleFilterEdges: string;
  cycleScopeCumulative: string;
  cycleScopeLast: string;
  cycleLegendCorners: string;
  cycleLegendEdges: string;
  cycleLengthTemplate: string;
  parityEvenDisplay: string;
  parityOddDisplay: string;
  cycleEmptyTitle: string;
  cycleEmptyDesc: string;

  // 6.4 Commutator
  commutatorTitle: string;
  commutatorSubtitle: string;
  modeCommutator: string;
  modeConjugate: string;
  presetsLabel: string;
  opALabel: string;
  opBLabel: string;
  expandedFormulaCommutator: string;
  expandedFormulaConjugate: string;
  applyToCubeBtn: string;
  step1: string;
  applyA: string;
  step2: string;
  applyB: string;
  step3: string;
  undoA: string;
  step4: string;
  undoB: string;
  commutatorCalloutTitle: string;
  commutatorCalloutDesc: string;
  commutatorCalloutStep1: string;
  commutatorCalloutStep2: string;
  commutatorInsightTitle: string;
  commutatorInsightDesc: string;
  commutatorPresets: {
    sexy: string;
    corner3Cycle: string;
    edge3Cycle: string;
    aPerm: string;
  };

  // 6.5 Order
  orderTitle: string;
  orderSubtitle: string;
  activeElementLabel: string;
  cyclicStep: string;
  identityReached: string;
  stepOnceBtn: string;
  pauseBtn: string;
  autoCycleBtn: string;
  resetCounterTitle: string;
  orderCalloutTitle: string;
  orderCalloutDesc: string;
  orderCalloutStep1: string;
  orderCalloutStep2: string;
  orderPresets: {
    r2u2: string;
    sune: string;
    sliceMU: string;
    ru: string;
    superflip: string;
  };

  // 6.6 Subgroups
  subgroupsTitle: string;
  subgroupsSubtitle: string;
  famousSubgroupsHeading: string;
  orderApprox: string;
  canonicalHeading: string;
  applyPatternBtn: string;
  subgroupCalloutTitle: string;
  subgroupCalloutDesc: string;
  subgroupCalloutStep1: string;
  subgroupCalloutStep2: string;
  mathPresets: {
    subgroups: Record<SubgroupId, { name: string; description: string }>;
    algorithms: Record<AlgorithmPresetId, { name: string; description: string; groupNote: string }>;
  };

  // 7. Orbit Validator (/validator)
  valValidTitle: string;
  valInvalidTitle: string;
  valValidDesc: string;
  valInvalidDesc: string;
  valRepairBtn: string;
  valResetSolvedBtn: string;
  valTamperSimTitle: string;
  valTamperSimDesc: string;
  valTwistCornerBtn: string;
  valTwistCornerDesc: string;
  valFlipEdgeBtn: string;
  valFlipEdgeDesc: string;
  valSwapPiecesBtn: string;
  valSwapPiecesDesc: string;
  valConserved: string;
  valViolated: string;
  valCornerTwistTitle: string;
  valCornerTwistDesc: string;
  valEdgeFlipTitle: string;
  valEdgeFlipDesc: string;
  valParityTitle: string;
  valParityDesc: string;
  valCosetsTitle: string;

  // 8. Solve (/solve)
  solveBadge: string;
  solveSolvedTitle: string;
  solveTitle: string;
  solveComputingTitle: string;
  solveComputingSub: string;
  solveAlreadyDoneTitle: string;
  solveAlreadyDoneDesc: string;
  solveScrambleBtn: string;
  solveTotalMoves: string;
  solveMoveUnitShort: string;
  solveStages: string;
  solveExecutedMoves: string;
  solveStageCounterTemplate: string;
  solveAcademyLink: string;
  solveGoalPrefix: string;
  visualTargetTitle: string;
  solveMovesForStage: string;
  solveStageAlreadySolved: string;
  solveStepBack: string;
  solveAutoPlay: string;
  solvePause: string;
  solveStepNext: string;
  solveSpeed: string;
  solverStages: Record<TutorialStepId, SolverStageTranslation>;

  // 9. Share (/share)
  shareTitle: string;
  shareDesc: string;
  shareStatusSolved: string;
  shareStatusSolvable: string;
  shareStatusInvalid: string;
  shareDirectLink: string;
  shareLinkCopied: string;
  shareCopyLink: string;
  shareScrambleTitle: string;
  shareCopyScramble: string;
  shareFaceletsTitle: string;
  shareCopyFacelets: string;
  shareViaWhatsApp: string;
  shareViaTelegram: string;
  shareViaX: string;
  shareNativeBtn: string;
  shareLoadedNotification: string;
  shareNativeTitle: string;
  shareNativeText: string;
  shareWhatsAppTextTemplate: string;
  shareTelegramText: string;
  shareXText: string;

  // 10. Shortcuts (/shortcuts)
  shortcutsTitle: string;
  shortcutsDesc: string;
  shortcutsFaces: string;
  shortcutsPrimes: string;
  shortcutsPrimesShift: string;
  shortcutsPrimesKey: string;
  shortcutsSlices: string;
  shortcutsUndo: string;
  shortcutsNavTitle: string;
  shortcutsNavHint: string;
  shortcutsDisabledNotice: string;

  // 11. Settings (/settings)
  settingsTitle: string;
  settingsSubtitle: string;
  settingsMotionSection: string;
  settingsMotionDesc: string;
  settingsSpeedSlow: string;
  settingsSpeedNormal: string;
  settingsSpeedFast: string;
  settingsLanguageSection: string;
  settingsCurrentLangText: string;
  settingsAudioSection: string;
  settingsAudioDesc: string;
  soundOn: string;
  soundOff: string;
  settingsAudioToggle: string;
  settingsAudioTestLabel: string;
  settingsAudioTest: string;
  settingsViewSection: string;
  swipeToTurnToggle: string;
  swipeToTurnDesc: string;
  cycleVectorsToggle: string;
  settingsCycleArrowsDesc: string;
  explodedView: string;
  settingsExplodedDesc: string;
  shortcutsEnabledToggle: string;
  shortcutsEnabledDesc: string;
  speedFast: string;
  speedMed: string;
  speedSlow: string;
  settingsResetDefaults: string;
  settingsResetSuccess: string;

  // 12. Visual Diagrams & Internal State Labels
  visualBottomPlate: string;
  visualFrontFaceLabel: string;
  visualBackSolvedBadge: string;
  visualCaptionStandard: string;
  visualCaptionWithBottom: string;
  stateIdentityLabel: string;
  stateCustomNetLabel: string;
  stateWebcamScanLabel: string;
  stateSharedScrambleLabel: string;
  stateSharedCubeLabel: string;
  statePhysicalInputLabel: string;
  statePracticeSetupLabel: string;
  stateScrambleLabelTemplate: string;
}
