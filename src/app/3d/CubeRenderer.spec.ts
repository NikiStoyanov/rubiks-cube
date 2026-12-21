import type * as THREE from 'three';
import { vi } from 'vitest';
import { RubikGroupAlgebra } from '../math/group-algebra';
import { type StandardMove } from '../types/cube';

vi.mock('three', async (importOriginal) => {
  const actual = await importOriginal<typeof import('three')>();
  class MockWebGLRenderer {
    domElement: HTMLCanvasElement;
    shadowMap = { enabled: false, type: actual.PCFSoftShadowMap };
    constructor() {
      this.domElement = document.createElement('canvas');
    }
    setSize(): void {}
    setPixelRatio(): void {}
    render(scene: THREE.Scene, camera: THREE.Camera): void {
      scene?.updateMatrixWorld?.(true);
      camera?.updateMatrixWorld?.(true);
    }
    dispose(): void {}
  }
  return {
    ...actual,
    WebGLRenderer: MockWebGLRenderer,
  };
});

describe('RubiksCube3D (3D Paint Mode & Pointer Controls)', () => {
  let RubiksCube3D: typeof import('./CubeRenderer').RubiksCube3D;
  let THREEMod: typeof import('three');
  let container: HTMLElement;
  let renderer: InstanceType<typeof RubiksCube3D>;
  let canvas: HTMLCanvasElement;

  beforeAll(async () => {
    THREEMod = await import('three');
    const mod = await import('./CubeRenderer');
    RubiksCube3D = mod.RubiksCube3D;
  });

  const setupRenderer = () => {
    container = document.createElement('div');
    Object.defineProperty(container, 'clientWidth', { value: 600, configurable: true });
    Object.defineProperty(container, 'clientHeight', { value: 500, configurable: true });
    document.body.appendChild(container);

    renderer = new RubiksCube3D(container);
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
    // jsdom lacks setPointerCapture/releasePointerCapture on canvas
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
    // Internal walls of UFR (1, 1, 1) facing -X, -Y, -Z are never exterior stickers
    expect(RubiksCube3D.isExteriorStickerFace('L', { x: 1, y: 1, z: 1 })).toBe(false);
    expect(RubiksCube3D.isExteriorStickerFace('D', { x: 1, y: 1, z: 1 })).toBe(false);
    expect(RubiksCube3D.isExteriorStickerFace('B', { x: 1, y: 1, z: 1 })).toBe(false);
    // Middle center edge UF (0, 1, 1) only exposes U and F
    expect(RubiksCube3D.isExteriorStickerFace('R', { x: 0, y: 1, z: 1 })).toBe(false);
    expect(RubiksCube3D.isExteriorStickerFace('L', { x: 0, y: 1, z: 1 })).toBe(false);
  });

  it('rejects raycast hits on internal cubie walls and refuses to tint non-sticker materials', () => {
    setupRenderer();
    renderer.isPaintMode = true;

    const clicks: unknown[] = [];
    renderer.onStickerClick = (ev) => clicks.push(ev);

    // Verify exterior UFR Front sticker (z=1.47) hits properly first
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

    // Aim camera nearly from the front-left so the ray passes squarely through the 0.06 crack (x in 0.47..0.53)
    // between UF(0,1,1) and UFR(1,1,1) at z=1.47 (passes z=1.47 at x=0.503) and strikes UFR's inner -X wall at z=1.20.
    const cam = (renderer as unknown as { camera: THREE.PerspectiveCamera }).camera;
    cam.position.set(0.1, 1.0, 5.5);
    cam.lookAt(0, 0, 0);
    cam.updateMatrixWorld(true);

    const innerHitClient = projectWorldToClient(new THREEMod.Vector3(0.53, 1.0, 1.2));
    const result = (
      renderer as unknown as { getStickerAtPointer: (x: number, y: number) => unknown }
    ).getStickerAtPointer(innerHitClient.x, innerHitClient.y);
    expect(result).toBeNull();

    // Even direct paintStickerMesh call refuses to recolor internal non-sticker materials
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
    const innerInitialHex = mats[1].color.getHex(); // index 1 = -X inner wall of UFR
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

    // Track whether OrbitControls on document receives matching pointermove / pointerup
    let docMoves = 0;
    let docUps = 0;
    const onDocMove = () => docMoves++;
    const onDocUp = () => docUps++;
    document.addEventListener('pointermove', onDocMove);
    document.addEventListener('pointerup', onDocUp);

    try {
      // Target exterior Front face of UFR cubie: (x=1.0, y=1.0, z=1.47)
      const pt = projectWorldToClient(new THREEMod.Vector3(1.0, 1.0, 1.47));

      canvas.dispatchEvent(createPointerEvent('pointerdown', pt.x, pt.y, 1));

      // Small 4px jitter during click should NOT reach OrbitControls pointermove listener
      canvas.dispatchEvent(createPointerEvent('pointermove', pt.x + 3, pt.y + 2, 1));
      expect(docMoves).toBe(0);

      // Release pointer: OrbitControls MUST receive pointerup (so state returns to NONE = -1)
      canvas.dispatchEvent(createPointerEvent('pointerup', pt.x + 3, pt.y + 2, 1));

      expect(docUps).toBe(1);
      expect(controls.state).toBe(-1); // OrbitControls _STATE.NONE
      expect(controls.enabled).toBe(true);
      expect(cam.position.distanceTo(initialCamPos)).toBeCloseTo(0, 6);
      expect(clicks.length).toBe(1);
      expect(clicks[0].face).toBe('F');
      expect(clicks[0].row).toBe(0);
      expect(clicks[0].col).toBe(2);

      // Now verify a deliberate drag (>= 10px) orbits cleanly WITHOUT painting
      docMoves = 0;
      docUps = 0;
      canvas.dispatchEvent(createPointerEvent('pointerdown', pt.x, pt.y, 2));
      canvas.dispatchEvent(createPointerEvent('pointermove', pt.x + 25, pt.y, 2));
      canvas.dispatchEvent(createPointerEvent('pointerup', pt.x + 25, pt.y, 2));

      expect(docMoves).toBe(1);
      expect(docUps).toBe(1);
      expect(controls.state).toBe(-1);
      expect(clicks.length).toBe(1); // Still only 1 click from before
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
        { elements: ['UFR', 'DBR'], length: 2 }, // Diagonal 2-cycle corners
        { elements: ['UF', 'UL', 'UB', 'UR'], length: 4 }, // 4-cycle edges
      ],
    });

    const arrowsGroup = (renderer as unknown as { arrowsGroup: THREE.Group }).arrowsGroup;

    // 2 corner nodes + 2 corner arcs (tube+cone each = 4) + 4 edge nodes + 4 edge arcs (8) = 18 meshes
    expect(arrowsGroup.children.length).toBe(18);
    expect(arrowsGroup.children.every((obj) => (obj as THREE.Mesh).isMesh)).toBe(true);

    // Every tube and node point must have finite coordinates cleanly outside cubie outer radius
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

    // Verify 2-cycle arcs (A -> B and B -> A) have distinct midpoints (no overlap)
    const firstTubeMid = new THREEMod.Box3()
      .setFromObject(tubes[0])
      .getCenter(new THREEMod.Vector3());
    const secondTubeMid = new THREEMod.Box3()
      .setFromObject(tubes[1])
      .getCenter(new THREEMod.Vector3());
    expect(firstTubeMid.distanceTo(secondTubeMid)).toBeGreaterThan(0.1);

    // Verify corners use amber and edges use cyan
    const cornerMat = tubes[0].material as THREE.MeshStandardMaterial;
    const edgeMat = tubes[2].material as THREE.MeshStandardMaterial;
    expect(cornerMat.color.getHex()).toBe(0xfbbf24);
    expect(edgeMat.color.getHex()).toBe(0x22d3ee);

    // Toggling off clears all cycle arrow meshes cleanly
    renderer.setHighlight({ showCycleArrows: false, cycleData: [] });
    expect(arrowsGroup.children.length).toBe(0);
  });

  it('keeps 3D cubie positions and orientations 100% synchronized with RubikGroupAlgebra across all face and slice turns (including E)', () => {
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

  it('keeps all exterior faces vibrantly colored (never black plastic) during mechanical twists, flips, swaps, and coset states', () => {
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
    // Swapped UFL <-> UFR puts Red at UFL and Orange at UFR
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
});
