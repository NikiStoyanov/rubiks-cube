import * as THREE from 'three';
import { vi } from 'vitest';
import { RubiksCube3D } from './cube-renderer';
import { RubikGroupAlgebra } from '../math/group-algebra';
import { type StandardMove } from '../models/cube.models';

function createMockWebGLRenderer(): THREE.WebGLRenderer {
  const domElement = document.createElement('canvas');
  return {
    domElement,
    shadowMap: { enabled: false, type: THREE.PCFSoftShadowMap },
    setSize(): void {},
    setPixelRatio(): void {},
    render(scene: THREE.Scene, camera: THREE.Camera): void {
      scene?.updateMatrixWorld?.(true);
      camera?.updateMatrixWorld?.(true);
    },
    dispose(): void {},
  } as unknown as THREE.WebGLRenderer;
}

describe('RubiksCube3D (3D Paint Mode & Pointer Controls)', () => {
  const THREEMod = THREE;
  let container: HTMLElement;
  let renderer: RubiksCube3D;
  let canvas: HTMLCanvasElement;

  const setupRenderer = () => {
    container = document.createElement('div');
    Object.defineProperty(container, 'clientWidth', { value: 600, configurable: true });
    Object.defineProperty(container, 'clientHeight', { value: 500, configurable: true });
    document.body.appendChild(container);

    renderer = new RubiksCube3D(container, createMockWebGLRenderer);
    canvas = container.querySelector('canvas')!;
    canvas.getBoundingClientRect = () =>
      ({
        left: 0,
        top: 0,
        right: 600,
        bottom: 500,
        width: 600,
        height: 500,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect;
    canvas.setPointerCapture = vi.fn();
    canvas.releasePointerCapture = vi.fn();
  };

  afterEach(() => {
    renderer?.destroy();
    container?.remove();
  });

  const projectWorldToClient = (worldPoint: THREE.Vector3) => {
    const cam = (renderer as unknown as { camera: THREE.PerspectiveCamera }).camera;
    cam.updateMatrixWorld(true);
    const ndc = worldPoint.clone().project(cam);
    return {
      x: (ndc.x * 0.5 + 0.5) * 600,
      y: (-ndc.y * 0.5 + 0.5) * 500,
    };
  };

  it('identifies only true exterior faces via isExteriorStickerFace', () => {
    expect(RubiksCube3D.isExteriorStickerFace('F', { x: 1, y: 1, z: 1 })).toBe(true);
    expect(RubiksCube3D.isExteriorStickerFace('U', { x: 1, y: 1, z: 1 })).toBe(true);
    expect(RubiksCube3D.isExteriorStickerFace('R', { x: 1, y: 1, z: 1 })).toBe(true);
    expect(RubiksCube3D.isExteriorStickerFace('L', { x: 1, y: 1, z: 1 })).toBe(false);
    expect(RubiksCube3D.isExteriorStickerFace('D', { x: 1, y: 1, z: 1 })).toBe(false);
    expect(RubiksCube3D.isExteriorStickerFace('B', { x: 1, y: 1, z: 1 })).toBe(false);
    expect(RubiksCube3D.isExteriorStickerFace('R', { x: 0, y: 1, z: 1 })).toBe(false);
    expect(RubiksCube3D.isExteriorStickerFace('L', { x: 0, y: 1, z: 1 })).toBe(false);
  });

  it('rejects raycast hits on internal cubie walls and refuses to tint non-sticker materials', () => {
    setupRenderer();
    renderer.isPaintMode = true;

    const extHitClient = projectWorldToClient(new THREEMod.Vector3(1.0, 1.0, 1.47));
    const extResult = (
      renderer as unknown as {
        getStickerAtPointer: (
          x: number,
          y: number,
        ) => { face: string; materialIndex: number } | null;
      }
    ).getStickerAtPointer(extHitClient.x, extHitClient.y);
    expect(extResult).not.toBeNull();
    expect(extResult?.face).toBe('F');

    const cam = (renderer as unknown as { camera: THREE.PerspectiveCamera }).camera;
    cam.position.set(0.1, 1.0, 5.5);
    cam.lookAt(0, 0, 0);
    cam.updateMatrixWorld(true);

    const innerHitClient = projectWorldToClient(new THREEMod.Vector3(0.53, 1.0, 1.2));
    const result = (
      renderer as unknown as { getStickerAtPointer: (x: number, y: number) => unknown }
    ).getStickerAtPointer(innerHitClient.x, innerHitClient.y);
    expect(result).toBeNull();

    const cubieInfos = (
      renderer as unknown as {
        cubieMeshes: { defaultCoord: { x: number; y: number; z: number }; mesh: THREE.Group }[];
      }
    ).cubieMeshes;
    const ufr = cubieInfos.find(
      (c) => c.defaultCoord.x === 1 && c.defaultCoord.y === 1 && c.defaultCoord.z === 1,
    )!;
    const ufrBody = ufr.mesh.children[0] as THREE.Mesh;
    const mats = ufrBody.material as THREE.MeshStandardMaterial[];
    const innerInitialHex = mats[1].color.getHex();
    renderer.paintStickerMesh(ufrBody, 1, '#22c55e');
    expect(mats[1].color.getHex()).toBe(innerInitialHex);
  });

  const createPointerEvent = (
    type: string,
    clientX: number,
    clientY: number,
    pointerId = 1,
  ): PointerEvent => {
    const ev = new MouseEvent(type, {
      bubbles: true,
      cancelable: true,
      button: 0,
      clientX,
      clientY,
    });
    Object.defineProperty(ev, 'pointerId', { value: pointerId });
    Object.defineProperty(ev, 'pointerType', { value: 'mouse' });
    return ev as unknown as PointerEvent;
  };

  it('paints exterior sticker cleanly without triggering camera rotation or trapping OrbitControls', () => {
    setupRenderer();
    renderer.isPaintMode = true;

    const clicks: { face: string; row: number; col: number; materialIndex: number }[] = [];
    renderer.onStickerClick = (ev) => clicks.push(ev);

    const cam = (renderer as unknown as { camera: THREE.PerspectiveCamera }).camera;
    const controls = (renderer as unknown as { controls: { state: number; enabled: boolean } })
      .controls;
    const initialCamPos = cam.position.clone();

    let docMoves = 0;
    let docUps = 0;
    const onDocMove = () => docMoves++;
    const onDocUp = () => docUps++;
    document.addEventListener('pointermove', onDocMove);
    document.addEventListener('pointerup', onDocUp);

    try {
      const pt = projectWorldToClient(new THREEMod.Vector3(1.0, 1.0, 1.47));

      canvas.dispatchEvent(createPointerEvent('pointerdown', pt.x, pt.y, 1));
      canvas.dispatchEvent(createPointerEvent('pointermove', pt.x + 3, pt.y + 2, 1));
      expect(docMoves).toBe(0);

      canvas.dispatchEvent(createPointerEvent('pointerup', pt.x + 3, pt.y + 2, 1));
      expect(docUps).toBe(1);
      expect(controls.state).toBe(-1);
      expect(controls.enabled).toBe(true);
      expect(cam.position.distanceTo(initialCamPos)).toBeCloseTo(0, 6);
      expect(clicks.length).toBe(1);
      expect(clicks[0].face).toBe('F');
      expect(clicks[0].row).toBe(0);
      expect(clicks[0].col).toBe(2);

      docMoves = 0;
      docUps = 0;
      canvas.dispatchEvent(createPointerEvent('pointerdown', pt.x, pt.y, 2));
      canvas.dispatchEvent(createPointerEvent('pointermove', pt.x + 25, pt.y, 2));
      canvas.dispatchEvent(createPointerEvent('pointerup', pt.x + 25, pt.y, 2));

      expect(docMoves).toBe(1);
      expect(docUps).toBe(1);
      expect(controls.state).toBe(-1);
      expect(clicks.length).toBe(1);
    } finally {
      document.removeEventListener('pointermove', onDocMove);
      document.removeEventListener('pointerup', onDocUp);
    }
  });

  it('draws separated 3D Tube+Cone cycle arrows outside cubie surfaces for corners, edges, and 2-cycles', () => {
    setupRenderer();

    renderer.setHighlight({
      showCycleArrows: true,
      cycleData: [
        { elements: ['UFR', 'DBR'], length: 2 },
        { elements: ['UF', 'UL', 'UB', 'UR'], length: 4 },
      ],
    });

    const arrowsGroup = (renderer as unknown as { arrowsGroup: THREE.Group }).arrowsGroup;
    expect(arrowsGroup.children.length).toBe(18);
    expect(arrowsGroup.children.every((obj) => (obj as THREE.Mesh).isMesh)).toBe(true);

    const tubes: THREE.Mesh[] = [];
    for (const child of arrowsGroup.children) {
      const mesh = child as THREE.Mesh;
      expect(Number.isFinite(mesh.position.x)).toBe(true);
      expect(Number.isFinite(mesh.position.y)).toBe(true);
      expect(Number.isFinite(mesh.position.z)).toBe(true);
      if (mesh.geometry.type === 'TubeGeometry') {
        tubes.push(mesh);
      }
    }

    expect(tubes.length).toBe(6);

    const firstTubeMid = new THREEMod.Box3()
      .setFromObject(tubes[0])
      .getCenter(new THREEMod.Vector3());
    const secondTubeMid = new THREEMod.Box3()
      .setFromObject(tubes[1])
      .getCenter(new THREEMod.Vector3());
    expect(firstTubeMid.distanceTo(secondTubeMid)).toBeGreaterThan(0.1);

    const cornerMat = tubes[0].material as THREE.MeshStandardMaterial;
    const edgeMat = tubes[2].material as THREE.MeshStandardMaterial;
    expect(cornerMat.color.getHex()).toBe(0xfbbf24);
    expect(edgeMat.color.getHex()).toBe(0x22d3ee);

    renderer.setHighlight({ showCycleArrows: false, cycleData: [] });
    expect(arrowsGroup.children.length).toBe(0);
  });

  it('keeps 3D cubie positions and orientations 100% synchronized with RubikGroupAlgebra across all face and slice turns', () => {
    setupRenderer();
    const moves: StandardMove[] = [
      'U',
      "U'",
      'D',
      "D'",
      'F',
      "F'",
      'B',
      "B'",
      'L',
      "L'",
      'R',
      "R'",
      'M',
      "M'",
      'E',
      "E'",
      'S',
      "S'",
    ];

    for (const move of moves) {
      renderer.resetToIdentity();
      renderer.applyMoveInstant(move);

      const threeState = renderer.getCubeState();
      const algState = RubikGroupAlgebra.applyMove(RubikGroupAlgebra.createIdentityState(), move);

      expect(threeState.corners.map((c) => c.pos)).toEqual(algState.corners.map((c) => c.pos));
      expect(threeState.corners.map((c) => c.orientation)).toEqual(
        algState.corners.map((c) => c.orientation),
      );
      expect(threeState.edges.map((e) => e.pos)).toEqual(algState.edges.map((e) => e.pos));
      expect(threeState.edges.map((e) => e.orientation)).toEqual(
        algState.edges.map((e) => e.orientation),
      );
    }
  });

  it('keeps all exterior faces vibrantly colored during mechanical twists, flips, swaps, and coset states', () => {
    setupRenderer();

    const assertNoBlackExteriorStickers = () => {
      const cubies = (
        renderer as unknown as {
          cubieMeshes: {
            mesh: THREE.Group;
            currentCoord: { x: number; y: number; z: number };
          }[];
        }
      ).cubieMeshes;

      const localNormals = [
        new THREEMod.Vector3(1, 0, 0),
        new THREEMod.Vector3(-1, 0, 0),
        new THREEMod.Vector3(0, 1, 0),
        new THREEMod.Vector3(0, -1, 0),
        new THREEMod.Vector3(0, 0, 1),
        new THREEMod.Vector3(0, 0, -1),
      ];

      const requiredExteriorNormals = (coord: {
        x: number;
        y: number;
        z: number;
      }): THREE.Vector3[] => {
        const res: THREE.Vector3[] = [];
        if (coord.x === 1) res.push(new THREEMod.Vector3(1, 0, 0));
        if (coord.x === -1) res.push(new THREEMod.Vector3(-1, 0, 0));
        if (coord.y === 1) res.push(new THREEMod.Vector3(0, 1, 0));
        if (coord.y === -1) res.push(new THREEMod.Vector3(0, -1, 0));
        if (coord.z === 1) res.push(new THREEMod.Vector3(0, 0, 1));
        if (coord.z === -1) res.push(new THREEMod.Vector3(0, 0, -1));
        return res;
      };

      for (const c of cubies) {
        const bodyMesh = c.mesh.children[0] as THREE.Mesh;
        const mats = bodyMesh.material as THREE.MeshStandardMaterial[];
        for (const extN of requiredExteriorNormals(c.currentCoord)) {
          let matchedMatIdx = -1;
          for (let i = 0; i < 6; i++) {
            const worldN = localNormals[i].clone().applyQuaternion(c.mesh.quaternion);
            if (worldN.dot(extN) > 0.9) {
              matchedMatIdx = i;
              break;
            }
          }
          expect(matchedMatIdx).toBeGreaterThanOrEqual(0);
          expect(mats[matchedMatIdx].userData['isSticker']).toBe(true);
          expect(mats[matchedMatIdx].color.getHex()).not.toBe(0x18181b);
        }
      }
    };

    renderer.twistCornerMesh(0, 1);
    assertNoBlackExteriorStickers();

    renderer.flipEdgeMesh(0);
    assertNoBlackExteriorStickers();

    renderer.swapPiecesMesh('corner', 0, 1);
    assertNoBlackExteriorStickers();

    const coset7 = RubikGroupAlgebra.createCosetState(
      RubikGroupAlgebra.createIdentityState(),
      1,
      1,
      true,
    );
    renderer.applyCustomState(coset7);
    assertNoBlackExteriorStickers();

    const net = renderer.get2DNet();
    const allSwappedColors = [
      net.U[2][0].color,
      net.F[0][0].color,
      net.L[0][2].color,
      net.U[2][2].color,
      net.F[0][2].color,
      net.R[0][0].color,
    ];
    expect(allSwappedColors).not.toContain('#18181b');
  });

  it('animates queued moves to completion, focuses all 6 faces, resizes, and renders all highlight modes', () => {
    setupRenderer();

    // Queue 2 moves and drive animate() frames until both complete
    const completed: string[] = [];
    renderer.animationSpeed = 0.8;
    renderer.animateMove('R', () => completed.push('R'));
    renderer.animateMove('U2', () => completed.push('U2'));
    expect(renderer.isAnimating).toBe(true);

    const driveFrame = (renderer as unknown as { animate: () => void }).animate;
    for (let i = 0; i < 12; i++) {
      driveFrame();
    }
    expect(completed).toEqual(['R', 'U2']);
    expect(renderer.isAnimating).toBe(false);

    // Explode factor, resize, focusFace across all 6 faces, resetCamera
    renderer.setExplode(0.4);
    renderer.resize();
    for (const f of ['U', 'D', 'F', 'B', 'L', 'R'] as const) {
      renderer.focusFace(f);
    }
    renderer.resetCamera();

    // Apply net colors & resetToIdentity
    const net = RubikGroupAlgebra.compute2DNet(
      RubikGroupAlgebra.applyAlgorithm(RubikGroupAlgebra.createIdentityState(), "F R'"),
    );
    renderer.applyNetColors(net);
    renderer.resetToIdentity();

    // All highlight modes: selected, orbit, affected, fixed, and antipodal 2-cycle arrow
    renderer.setHighlight({
      selectedPieceType: 'corner',
      selectedPieceId: 0,
      orbitPieces: [{ type: 'corner', id: 1 }],
      affectedPieces: [{ type: 'edge', id: 0 }],
      fixedPieces: [{ type: 'edge', id: 1 }],
      showCycleArrows: true,
      cycleData: [{ elements: ['UFL', 'DBR'], length: 2 }],
      explodedOffset: 0.2,
    });
    expect(
      (renderer as unknown as { arrowsGroup: THREE.Group }).arrowsGroup.children.length,
    ).toBeGreaterThan(0);

    renderer.setHighlight({ showCycleArrows: false, cycleData: [] });
    expect((renderer as unknown as { arrowsGroup: THREE.Group }).arrowsGroup.children.length).toBe(
      0,
    );
  });

  it('triggers swipe-to-turn on drag, fires onPieceClick on tap, and recovers on pointercancel', () => {
    setupRenderer();
    renderer.isPaintMode = false;
    renderer.enableSwipeToTurn = true;

    const swipedMoves: StandardMove[] = [];
    const clickedPieces: { type: string; id: number; name: string }[] = [];
    renderer.onSwipeMove = (m) => swipedMoves.push(m);
    renderer.onPieceClick = (type, id, name) => clickedPieces.push({ type, id, name });

    // Project UFR corner (x=1, y=1, z=1) onto canvas
    const ufrScreen = new THREEMod.Vector3(1.0, 1.0, 1.5).project(
      (renderer as unknown as { camera: THREE.PerspectiveCamera }).camera,
    );
    const sx = (ufrScreen.x * 0.5 + 0.5) * 600;
    const sy = (-ufrScreen.y * 0.5 + 0.5) * 500;

    // 1. Short click triggers onPieceClick
    canvas.dispatchEvent(
      new PointerEvent('pointerdown', { button: 0, clientX: sx, clientY: sy, bubbles: true }),
    );
    window.dispatchEvent(
      new PointerEvent('pointerup', { button: 0, clientX: sx + 1, clientY: sy + 1, bubbles: true }),
    );
    expect(clickedPieces.length).toBe(1);

    // 2. Swipe >= 18px triggers onSwipeMove and suppresses click
    canvas.dispatchEvent(
      new PointerEvent('pointerdown', { button: 0, clientX: sx, clientY: sy, bubbles: true }),
    );
    window.dispatchEvent(
      new PointerEvent('pointermove', {
        button: 0,
        clientX: sx + 40,
        clientY: sy,
        bubbles: true,
      }),
    );
    window.dispatchEvent(
      new PointerEvent('pointermove', {
        button: 0,
        clientX: sx + 55,
        clientY: sy,
        bubbles: true,
      }),
    );
    window.dispatchEvent(
      new PointerEvent('pointerup', { button: 0, clientX: sx + 55, clientY: sy, bubbles: true }),
    );
    expect(swipedMoves.length).toBe(1);

    // 3. pointercancel cleanly restores controls
    canvas.dispatchEvent(
      new PointerEvent('pointerdown', { button: 0, clientX: sx, clientY: sy, bubbles: true }),
    );
    window.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true }));
    expect((renderer as unknown as { controls: { enabled: boolean } }).controls.enabled).toBe(true);

    // 4. Right-click is ignored
    canvas.dispatchEvent(
      new PointerEvent('pointerdown', { button: 2, clientX: sx, clientY: sy, bubbles: true }),
    );
    window.dispatchEvent(
      new PointerEvent('pointerup', { button: 2, clientX: sx, clientY: sy, bubbles: true }),
    );
    expect(clickedPieces.length).toBe(1);
  });
});
