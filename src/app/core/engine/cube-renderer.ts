import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  CubeState,
  CornerPiece,
  EdgePiece,
  FaceName,
  PieceCoord,
  DisjointCycle,
  Facelet2D,
  Net2DFaces,
  PieceType,
  StandardMove,
} from '../models/cube.models';
import {
  FACE_COLORS,
  INITIAL_CORNERS,
  INITIAL_EDGES,
  INITIAL_CENTERS,
  RubikGroupAlgebra,
} from '../math/group-algebra';

export interface HighlightConfig {
  selectedPieceType?: 'corner' | 'edge' | 'all';
  selectedPieceId?: number;
  orbitPieces?: { type: 'corner' | 'edge'; id: number }[];
  fixedPieces?: { type: 'corner' | 'edge'; id: number }[];
  affectedPieces?: { type: 'corner' | 'edge'; id: number }[];
  showCycleArrows?: boolean;
  cycleData?: DisjointCycle[];
  explodedOffset?: number;
}

interface CubieMeshInfo {
  mesh: THREE.Group;
  baseMaterials: THREE.MeshStandardMaterial[];
  pieceType: 'corner' | 'edge' | 'center';
  pieceId: number;
  defaultCoord: PieceCoord;
  currentCoord: PieceCoord;
  outlineMesh?: THREE.LineSegments;
  highlightBox?: THREE.Mesh;
}

export class RubiksCube3D {
  private container: HTMLElement;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private controls: OrbitControls;
  private animationFrameId: number | null = null;

  private cubeGroup: THREE.Group;
  private pivotGroup: THREE.Group;
  private arrowsGroup: THREE.Group;
  private cubieMeshes: CubieMeshInfo[] = [];

  // Animation state
  public isAnimating = false;
  private animationQueue: {
    move: string;
    onComplete?: () => void;
  }[] = [];
  private currentAnimation: {
    axis: THREE.Vector3;
    targetAngle: number;
    currentAngle: number;
    cubies: THREE.Group[];
    onComplete?: () => void;
  } | null = null;

  public animationSpeed = 0.22; // radians per step
  public explodeFactor = 0;

  private raycaster = new THREE.Raycaster();
  private mouse = new THREE.Vector2();
  public onPieceClick?: (pieceType: 'corner' | 'edge', pieceId: number, name: string) => void;
  public onStickerClick?: (event: {
    face: FaceName;
    row: number;
    col: number;
    pieceType: 'corner' | 'edge' | 'center';
    pieceId: number;
    materialIndex: number;
    bodyMesh: THREE.Mesh;
  }) => void;
  public onSwipeMove?: (move: StandardMove) => void;
  public enableSwipeToTurn = true;
  public isPaintMode = false;
  private swipeTriggered = false;
  private orbitControlsIntercepted = false;
  private pointerDragExceededClickThreshold = false;

  private resizeObserver: ResizeObserver | null = null;

  constructor(
    container: HTMLElement,
    rendererFactory?: (options: THREE.WebGLRendererParameters) => THREE.WebGLRenderer,
  ) {
    this.container = container;
    const width = container.clientWidth || 600;
    const height = container.clientHeight || 500;

    // Scene
    this.scene = new THREE.Scene();

    // Camera
    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    this.camera.position.set(4.2, 3.6, 5.0);

    // Renderer
    this.renderer = rendererFactory
      ? rendererFactory({ antialias: true, alpha: true })
      : new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    // Controls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 3.2;
    this.controls.maxDistance = 14;

    // Groups
    this.cubeGroup = new THREE.Group();
    this.pivotGroup = new THREE.Group();
    this.arrowsGroup = new THREE.Group();
    this.scene.add(this.cubeGroup);
    this.scene.add(this.pivotGroup);
    this.scene.add(this.arrowsGroup);

    this.setupLighting();
    this.buildCube();

    // Event listeners
    window.addEventListener('resize', this.handleResize);
    if (typeof ResizeObserver !== 'undefined' && this.container) {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }
    this.renderer.domElement.style.touchAction = 'none';
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown, {
      capture: true,
    });
    window.addEventListener('pointermove', this.handlePointerMove, { capture: true });
    window.addEventListener('pointerup', this.handlePointerUp, { capture: true });
    window.addEventListener('pointercancel', this.handlePointerCancel, { capture: true });

    this.animate = this.animate.bind(this);
    this.animate();
  }

  private setupLighting(): void {
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    this.scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 1.4);
    dirLight1.position.set(12, 16, 14);
    dirLight1.castShadow = true;
    this.scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0x8bc9ff, 0.7);
    dirLight2.position.set(-12, -10, -12);
    this.scene.add(dirLight2);

    const pointLight = new THREE.PointLight(0xffffff, 0.4, 20);
    pointLight.position.set(0, 0, 7);
    this.scene.add(pointLight);
  }

  private buildCube(): void {
    const size = 0.94;
    const innerColor = 0x18181b;

    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          if (x === 0 && y === 0 && z === 0) continue; // center empty

          const cubieGroup = new THREE.Group();
          cubieGroup.position.set(x, y, z);

          // Box geometry
          const bodyGeom = new THREE.BoxGeometry(size, size, size);

          // Materials: [+X, -X, +Y, -Y, +Z, -Z]
          const materials: THREE.MeshStandardMaterial[] = [
            this.createFaceMaterial(x === 1 ? FACE_COLORS.R : innerColor, x === 1), // +X Right (Red)
            this.createFaceMaterial(x === -1 ? FACE_COLORS.L : innerColor, x === -1), // -X Left (Orange)
            this.createFaceMaterial(y === 1 ? FACE_COLORS.U : innerColor, y === 1), // +Y Up (Yellow)
            this.createFaceMaterial(y === -1 ? FACE_COLORS.D : innerColor, y === -1), // -Y Down (White)
            this.createFaceMaterial(z === 1 ? FACE_COLORS.F : innerColor, z === 1), // +Z Front (Green)
            this.createFaceMaterial(z === -1 ? FACE_COLORS.B : innerColor, z === -1), // -Z Back (Blue)
          ];

          const bodyMesh = new THREE.Mesh(bodyGeom, materials);
          bodyMesh.castShadow = true;
          bodyMesh.receiveShadow = true;
          cubieGroup.add(bodyMesh);

          // Glowing wireframe outline for highlighting
          const edgesGeom = new THREE.EdgesGeometry(
            new THREE.BoxGeometry(size * 1.05, size * 1.05, size * 1.05),
          );
          const lineMaterial = new THREE.LineBasicMaterial({
            color: 0x38bdf8,
            linewidth: 3,
            transparent: true,
            opacity: 1,
            depthTest: false,
          });
          const outline = new THREE.LineSegments(edgesGeom, lineMaterial);
          outline.renderOrder = 999;
          outline.visible = false;
          cubieGroup.add(outline);

          // Translucent glowing halo box
          const boxGeom = new THREE.BoxGeometry(size * 1.04, size * 1.04, size * 1.04);
          const boxMaterial = new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.25,
            depthWrite: false,
            depthTest: false,
            side: THREE.DoubleSide,
          });
          const highlightBox = new THREE.Mesh(boxGeom, boxMaterial);
          highlightBox.renderOrder = 998;
          highlightBox.visible = false;
          cubieGroup.add(highlightBox);

          // Determine piece type and id
          const isCorner = Math.abs(x) + Math.abs(y) + Math.abs(z) === 3;
          const isEdge = Math.abs(x) + Math.abs(y) + Math.abs(z) === 2;
          const pieceType = isCorner ? 'corner' : isEdge ? 'edge' : 'center';

          let pieceId = 0;
          if (isCorner) {
            const found = INITIAL_CORNERS.find(
              (c) => c.homePos.x === x && c.homePos.y === y && c.homePos.z === z,
            );
            if (found) pieceId = found.id;
          } else if (isEdge) {
            const found = INITIAL_EDGES.find(
              (e) => e.homePos.x === x && e.homePos.y === y && e.homePos.z === z,
            );
            if (found) pieceId = found.id;
          } else {
            const found = INITIAL_CENTERS.find(
              (c) => c.homePos.x === x && c.homePos.y === y && c.homePos.z === z,
            );
            if (found) pieceId = found.id;
          }

          cubieGroup.userData = {
            pieceType,
            pieceId,
            defaultCoord: { x, y, z },
          };

          this.cubieMeshes.push({
            mesh: cubieGroup,
            baseMaterials: materials,
            pieceType,
            pieceId,
            defaultCoord: { x, y, z },
            currentCoord: { x, y, z },
            outlineMesh: outline,
            highlightBox,
          });

          this.cubeGroup.add(cubieGroup);
        }
      }
    }
  }

  private createFaceMaterial(
    color: string | number,
    isSticker: boolean,
  ): THREE.MeshStandardMaterial {
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(color),
      roughness: isSticker ? 0.25 : 0.85,
      metalness: isSticker ? 0.08 : 0.05,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    mat.userData = { isSticker };
    return mat;
  }

  public setExplode(factor: number): void {
    this.explodeFactor = Math.max(0, Math.min(1.5, factor));
    this.updateCubiePositions();
  }

  private updateCubiePositions(): void {
    const spacing = 1.0 + this.explodeFactor * 0.7;
    for (const c of this.cubieMeshes) {
      c.mesh.position.set(
        c.currentCoord.x * spacing,
        c.currentCoord.y * spacing,
        c.currentCoord.z * spacing,
      );
    }
  }

  // Snap position & quaternion to exact orthogonal grid
  private snapCubie(cubie: THREE.Group, info: CubieMeshInfo): void {
    const spacing = 1.0 + this.explodeFactor * 0.7;
    const rx = Math.round(cubie.position.x / spacing);
    const ry = Math.round(cubie.position.y / spacing);
    const rz = Math.round(cubie.position.z / spacing);

    info.currentCoord = { x: rx, y: ry, z: rz };
    cubie.position.set(rx * spacing, ry * spacing, rz * spacing);

    // Snap quaternion
    const m = new THREE.Matrix4().makeRotationFromQuaternion(cubie.quaternion);
    const te = m.elements;
    for (let i = 0; i < 16; i++) {
      if (i % 4 === 3 || i >= 12) continue;
      te[i] = Math.round(te[i]);
    }
    cubie.quaternion.setFromRotationMatrix(m);
    cubie.updateMatrixWorld(true);
  }

  // Read the mathematically authentic CubeState directly from the 3D meshes
  public getCubeState(): CubeState {
    const corners: CornerPiece[] = [];
    const edges: EdgePiece[] = [];
    const centers = INITIAL_CENTERS.map((c) => ({ ...c }));

    for (const c of this.cubieMeshes) {
      if (c.pieceType === 'corner') {
        const posIdx = INITIAL_CORNERS.findIndex(
          (ic) =>
            ic.homePos.x === c.currentCoord.x &&
            ic.homePos.y === c.currentCoord.y &&
            ic.homePos.z === c.currentCoord.z,
        );

        // Compute orientation twist (0, 1, 2)
        const vPrimary = new THREE.Vector3(0, c.defaultCoord.y, 0);
        const vCur = vPrimary.clone().applyQuaternion(c.mesh.quaternion);
        let orientation: number;

        if (Math.round(vCur.y) === c.currentCoord.y) {
          orientation = 0;
        } else {
          // Check 120 vs 240 degree twist around current diagonal axis
          const diag = new THREE.Vector3(
            c.currentCoord.x,
            c.currentCoord.y,
            c.currentCoord.z,
          ).normalize();
          const q120 = new THREE.Quaternion().setFromAxisAngle(diag, (2 * Math.PI) / 3);
          const v120 = new THREE.Vector3(0, c.currentCoord.y, 0).applyQuaternion(q120);

          if (
            Math.round(vCur.x) === Math.round(v120.x) &&
            Math.round(vCur.z) === Math.round(v120.z)
          ) {
            orientation = 1;
          } else {
            orientation = 2;
          }
        }

        corners.push({
          id: c.pieceId,
          name: INITIAL_CORNERS[c.pieceId].name,
          homePos: { ...INITIAL_CORNERS[c.pieceId].homePos },
          pos: posIdx !== -1 ? posIdx : c.pieceId,
          orientation,
          faces: [...INITIAL_CORNERS[c.pieceId].faces],
        });
      } else if (c.pieceType === 'edge') {
        const posIdx = INITIAL_EDGES.findIndex(
          (ie) =>
            ie.homePos.x === c.currentCoord.x &&
            ie.homePos.y === c.currentCoord.y &&
            ie.homePos.z === c.currentCoord.z,
        );

        // Compute edge orientation flip (0 or 1)
        const isDefaultUD = c.defaultCoord.y !== 0;
        const vPrimary = isDefaultUD
          ? new THREE.Vector3(0, c.defaultCoord.y, 0)
          : new THREE.Vector3(0, 0, c.defaultCoord.z);
        const vCur = vPrimary.clone().applyQuaternion(c.mesh.quaternion);

        const curIsUD = c.currentCoord.y !== 0;
        const orientation = curIsUD
          ? Math.abs(Math.round(vCur.y)) === 1
            ? 0
            : 1
          : Math.abs(Math.round(vCur.z)) === 1
            ? 0
            : 1;

        edges.push({
          id: c.pieceId,
          name: INITIAL_EDGES[c.pieceId].name,
          homePos: { ...INITIAL_EDGES[c.pieceId].homePos },
          pos: posIdx !== -1 ? posIdx : c.pieceId,
          orientation,
          faces: [...INITIAL_EDGES[c.pieceId].faces],
        });
      }
    }

    corners.sort((a, b) => a.id - b.id);
    edges.sort((a, b) => a.id - b.id);

    return { corners, edges, centers };
  }

  // Reset all 3D meshes to default solved state
  public resetToIdentity(): void {
    if (this.currentAnimation) {
      for (const cubie of this.currentAnimation.cubies) {
        this.cubeGroup.attach(cubie);
      }
      this.currentAnimation = null;
    }
    this.animationQueue = [];
    this.isAnimating = false;
    this.pivotGroup.position.set(0, 0, 0);
    this.pivotGroup.rotation.set(0, 0, 0);
    this.pivotGroup.quaternion.identity();

    for (const c of this.cubieMeshes) {
      c.currentCoord = { ...c.defaultCoord };
      c.mesh.quaternion.identity();
      c.mesh.rotation.set(0, 0, 0);

      const bodyMesh = c.mesh.children[0] as THREE.Mesh;
      if (bodyMesh && Array.isArray(bodyMesh.material)) {
        const mats = bodyMesh.material as THREE.MeshStandardMaterial[];
        const { x, y, z } = c.defaultCoord;
        const faceSpecs: { ext: boolean; hex: string }[] = [
          { ext: x === 1, hex: FACE_COLORS.R },
          { ext: x === -1, hex: FACE_COLORS.L },
          { ext: y === 1, hex: FACE_COLORS.U },
          { ext: y === -1, hex: FACE_COLORS.D },
          { ext: z === 1, hex: FACE_COLORS.F },
          { ext: z === -1, hex: FACE_COLORS.B },
        ];
        for (let i = 0; i < 6; i++) {
          const spec = faceSpecs[i];
          if (mats[i]) {
            if (spec.ext) {
              mats[i].color.setStyle(spec.hex);
            } else {
              mats[i].color.setHex(0x18181b);
            }
            mats[i].roughness = spec.ext ? 0.2 : 0.8;
            mats[i].metalness = spec.ext ? 0.05 : 0.1;
            mats[i].userData['isSticker'] = spec.ext;
            mats[i].needsUpdate = true;
          }
        }
      }
    }
    this.updateCubiePositions();
  }

  // Apply arbitrary custom CubeState to 3D meshes by resetting coords and painting facelets
  public applyCustomState(state: CubeState): void {
    this.clearCycleArrows();
    this.resetToIdentity();
    const net = RubikGroupAlgebra.compute2DNet(state);
    this.applyNetColors(net);
  }

  // Directly paint 3D outer facelet stickers according to a 2D Net
  public applyNetColors(net: Net2DFaces): void {
    for (const c of this.cubieMeshes) {
      const bodyMesh = c.mesh.children[0] as THREE.Mesh;
      if (!bodyMesh || !Array.isArray(bodyMesh.material)) continue;
      const mats = bodyMesh.material as THREE.MeshStandardMaterial[];
      const { x, y, z } = c.defaultCoord;

      const setMat = (idx: number, hex?: string) => {
        if (hex && mats[idx]) {
          mats[idx].color.set(hex);
          mats[idx].needsUpdate = true;
        }
      };

      // +X: R face (index 0)
      if (x === 1) {
        const r = 1 - y;
        const col = 1 - z;
        setMat(0, net.R?.[r]?.[col]?.color);
      }
      // -X: L face (index 1)
      if (x === -1) {
        const r = 1 - y;
        const col = z + 1;
        setMat(1, net.L?.[r]?.[col]?.color);
      }
      // +Y: U face (index 2)
      if (y === 1) {
        const r = z + 1;
        const col = x + 1;
        setMat(2, net.U?.[r]?.[col]?.color);
      }
      // -Y: D face (index 3)
      if (y === -1) {
        const r = 1 - z;
        const col = x + 1;
        setMat(3, net.D?.[r]?.[col]?.color);
      }
      // +Z: F face (index 4)
      if (z === 1) {
        const r = 1 - y;
        const col = x + 1;
        setMat(4, net.F?.[r]?.[col]?.color);
      }
      // -Z: B face (index 5)
      if (z === -1) {
        const r = 1 - y;
        const col = 1 - x;
        setMat(5, net.B?.[r]?.[col]?.color);
      }
    }
  }

  // Paint a single sticker on a cubie mesh immediately (ignoring internal hidden plastic walls)
  public paintStickerMesh(bodyMesh: THREE.Mesh, materialIndex: number, colorHex: string): void {
    if (bodyMesh && Array.isArray(bodyMesh.material) && materialIndex >= 0 && materialIndex < 6) {
      const mat = bodyMesh.material[materialIndex] as THREE.MeshStandardMaterial;
      if (mat && mat.color && mat.userData?.['isSticker'] === true) {
        mat.color.set(colorHex);
        mat.needsUpdate = true;
      }
    }
  }

  // Physical tampering simulation methods for Orbit Validator
  public twistCornerMesh(pieceId: number, twistDelta: number): void {
    const c = this.cubieMeshes.find((m) => m.pieceType === 'corner' && m.pieceId === pieceId);
    if (!c) return;
    const axis = new THREE.Vector3(
      c.currentCoord.x,
      c.currentCoord.y,
      c.currentCoord.z,
    ).normalize();
    const q = new THREE.Quaternion().setFromAxisAngle(axis, twistDelta * ((2 * Math.PI) / 3));
    c.mesh.quaternion.premultiply(q);
    c.mesh.updateMatrixWorld(true);
  }

  public flipEdgeMesh(pieceId: number): void {
    const c = this.cubieMeshes.find((m) => m.pieceType === 'edge' && m.pieceId === pieceId);
    if (!c) return;
    // Rotate 180 deg around the bisector of the two exterior face normals so stickers swap on the outside
    // without exposing hidden internal plastic faces.
    const bisector = new THREE.Vector3(c.currentCoord.x, c.currentCoord.y, c.currentCoord.z);
    if (bisector.lengthSq() < 0.001) return;
    bisector.normalize();
    const q = new THREE.Quaternion().setFromAxisAngle(bisector, Math.PI);
    c.mesh.quaternion.premultiply(q);
    c.mesh.updateMatrixWorld(true);
  }

  public swapPiecesMesh(type: 'corner' | 'edge', id1: number, id2: number): void {
    const c1 = this.cubieMeshes.find((m) => m.pieceType === type && m.pieceId === id1);
    const c2 = this.cubieMeshes.find((m) => m.pieceType === type && m.pieceId === id2);
    if (!c1 || !c2) return;

    const colors1 = this.getExteriorStickerColorsWorld(c1);
    const colors2 = this.getExteriorStickerColorsWorld(c2);

    const tmpCoord = { ...c1.currentCoord };
    c1.currentCoord = { ...c2.currentCoord };
    c2.currentCoord = tmpCoord;
    this.updateCubiePositions();

    this.applyExteriorStickerColors(c1, colors1);
    this.applyExteriorStickerColors(c2, colors2);
  }

  private getExteriorStickerColorsWorld(cubie: CubieMeshInfo): number[] {
    const bodyMesh = cubie.mesh.children[0] as THREE.Mesh;
    if (!bodyMesh || !Array.isArray(bodyMesh.material)) return [];
    const mats = bodyMesh.material as THREE.MeshStandardMaterial[];
    const colors: number[] = [];

    // Order exterior normals consistently (+Y/-Y primary, +Z/-Z, +X/-X) so swapped stickers remain vibrant
    const { x, y, z } = cubie.currentCoord;
    const targetNormals: THREE.Vector3[] = [];
    if (y === 1) targetNormals.push(new THREE.Vector3(0, 1, 0));
    if (y === -1) targetNormals.push(new THREE.Vector3(0, -1, 0));
    if (z === 1) targetNormals.push(new THREE.Vector3(0, 0, 1));
    if (z === -1) targetNormals.push(new THREE.Vector3(0, 0, -1));
    if (x === 1) targetNormals.push(new THREE.Vector3(1, 0, 0));
    if (x === -1) targetNormals.push(new THREE.Vector3(-1, 0, 0));

    const localNormals = [
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(-1, 0, 0),
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(0, -1, 0),
      new THREE.Vector3(0, 0, 1),
      new THREE.Vector3(0, 0, -1),
    ];

    cubie.mesh.updateMatrixWorld(true);
    for (const targetN of targetNormals) {
      let bestIdx = -1;
      let bestDot = -Infinity;
      for (let i = 0; i < 6; i++) {
        const wn = localNormals[i].clone().applyQuaternion(cubie.mesh.quaternion);
        const dot = wn.dot(targetN);
        if (dot > bestDot) {
          bestDot = dot;
          bestIdx = i;
        }
      }
      if (bestIdx >= 0 && mats[bestIdx]?.userData?.['isSticker'] === true) {
        colors.push(mats[bestIdx].color.getHex());
      }
    }
    return colors;
  }

  private applyExteriorStickerColors(cubie: CubieMeshInfo, stickerColors: number[]): void {
    const bodyMesh = cubie.mesh.children[0] as THREE.Mesh;
    if (!bodyMesh || !Array.isArray(bodyMesh.material)) return;
    const mats = bodyMesh.material as THREE.MeshStandardMaterial[];

    cubie.mesh.quaternion.identity();
    cubie.mesh.rotation.set(0, 0, 0);
    cubie.mesh.updateMatrixWorld(true);

    const { x, y, z } = cubie.currentCoord;
    const exteriorIndices: number[] = [];
    if (y === 1) exteriorIndices.push(2);
    else if (y === -1) exteriorIndices.push(3);
    if (z === 1) exteriorIndices.push(4);
    else if (z === -1) exteriorIndices.push(5);
    if (x === 1) exteriorIndices.push(0);
    else if (x === -1) exteriorIndices.push(1);

    for (let i = 0; i < 6; i++) {
      const extPos = exteriorIndices.indexOf(i);
      const isSticker = extPos !== -1 && stickerColors[extPos] !== undefined;
      mats[i].color.setHex(isSticker ? stickerColors[extPos] : 0x18181b);
      mats[i].roughness = isSticker ? 0.2 : 0.8;
      mats[i].metalness = isSticker ? 0.05 : 0.1;
      mats[i].userData['isSticker'] = isSticker;
      mats[i].needsUpdate = true;
    }
  }

  // Generate 2D Unfolded Net representation of all 6 faces
  public get2DNet(): Net2DFaces {
    const result: Partial<Net2DFaces> = {};

    const faceConfigs: {
      face: FaceName;
      normal: THREE.Vector3;
      getCoords: (row: number, col: number) => { x: number; y: number; z: number };
    }[] = [
      {
        face: 'U',
        normal: new THREE.Vector3(0, 1, 0),
        getCoords: (r, c) => ({ x: c - 1, y: 1, z: r - 1 }),
      },
      {
        face: 'D',
        normal: new THREE.Vector3(0, -1, 0),
        getCoords: (r, c) => ({ x: c - 1, y: -1, z: 1 - r }),
      },
      {
        face: 'F',
        normal: new THREE.Vector3(0, 0, 1),
        getCoords: (r, c) => ({ x: c - 1, y: 1 - r, z: 1 }),
      },
      {
        face: 'B',
        normal: new THREE.Vector3(0, 0, -1),
        getCoords: (r, c) => ({ x: 1 - c, y: 1 - r, z: -1 }),
      },
      {
        face: 'L',
        normal: new THREE.Vector3(-1, 0, 0),
        getCoords: (r, c) => ({ x: -1, y: 1 - r, z: c - 1 }),
      },
      {
        face: 'R',
        normal: new THREE.Vector3(1, 0, 0),
        getCoords: (r, c) => ({ x: 1, y: 1 - r, z: 1 - c }),
      },
    ];

    const materialNormals = [
      new THREE.Vector3(1, 0, 0), // 0: +X (R)
      new THREE.Vector3(-1, 0, 0), // 1: -X (L)
      new THREE.Vector3(0, 1, 0), // 2: +Y (U)
      new THREE.Vector3(0, -1, 0), // 3: -Y (D)
      new THREE.Vector3(0, 0, 1), // 4: +Z (F)
      new THREE.Vector3(0, 0, -1), // 5: -Z (B)
    ];

    const materialColors = [
      FACE_COLORS.R,
      FACE_COLORS.L,
      FACE_COLORS.U,
      FACE_COLORS.D,
      FACE_COLORS.F,
      FACE_COLORS.B,
    ];

    for (const config of faceConfigs) {
      const grid: Facelet2D[][] = [];
      for (let r = 0; r < 3; r++) {
        const row: Facelet2D[] = [];
        for (let c = 0; c < 3; c++) {
          const target = config.getCoords(r, c);
          const cubie = this.cubieMeshes.find(
            (m) =>
              m.currentCoord.x === target.x &&
              m.currentCoord.y === target.y &&
              m.currentCoord.z === target.z,
          );

          let color = FACE_COLORS[config.face];
          let pieceType: PieceType = 'center';
          let pieceId = 0;
          let pieceName: string = config.face;

          if (cubie) {
            pieceType = cubie.pieceType;
            pieceId = cubie.pieceId;
            if (pieceType === 'corner') {
              pieceName = INITIAL_CORNERS[pieceId]?.name || 'Corner';
            } else if (pieceType === 'edge') {
              pieceName = INITIAL_EDGES[pieceId]?.name || 'Edge';
            }

            let bestDot = -Infinity;
            let bestIdx = 0;
            for (let m = 0; m < 6; m++) {
              const worldVec = materialNormals[m].clone().applyQuaternion(cubie.mesh.quaternion);
              const dot = worldVec.dot(config.normal);
              if (dot > bestDot) {
                bestDot = dot;
                bestIdx = m;
              }
            }
            if (bestDot > 0.5) {
              const bodyMesh = cubie.mesh.children[0] as THREE.Mesh;
              if (bodyMesh && Array.isArray(bodyMesh.material) && bodyMesh.material[bestIdx]) {
                const mat = bodyMesh.material[bestIdx] as THREE.MeshStandardMaterial;
                color = '#' + mat.color.getHexString();
              } else {
                color = materialColors[bestIdx];
              }
            }
          }

          row.push({
            face: config.face,
            row: r,
            col: c,
            color,
            pieceType,
            pieceId,
            name: pieceName,
          });
        }
        grid.push(row);
      }
      result[config.face] = grid;
    }

    return result as Net2DFaces;
  }

  // Helper to extract rotation parameters for any move
  private getMoveParameters(move: string): {
    axis: THREE.Vector3;
    angle: number;
    filter: (coord: PieceCoord) => boolean;
  } {
    const cleanMove = move.trim();
    const face = cleanMove[0].toUpperCase();
    const isInverse = cleanMove.includes("'");
    const isDouble = cleanMove.includes('2');

    let baseAngle = -Math.PI / 2; // Standard clockwise angle looking from outside
    if (isDouble) baseAngle = -Math.PI;
    if (isInverse) baseAngle = Math.PI / 2;

    let axis = new THREE.Vector3(0, 1, 0);
    let filter = (c: PieceCoord) => c.y === 1;

    switch (face) {
      case 'U':
        axis = new THREE.Vector3(0, 1, 0);
        filter = (c) => c.y === 1;
        break;
      case 'D':
        axis = new THREE.Vector3(0, -1, 0);
        filter = (c) => c.y === -1;
        break;
      case 'R':
        axis = new THREE.Vector3(1, 0, 0);
        filter = (c) => c.x === 1;
        break;
      case 'L':
        axis = new THREE.Vector3(-1, 0, 0);
        filter = (c) => c.x === -1;
        break;
      case 'F':
        axis = new THREE.Vector3(0, 0, 1);
        filter = (c) => c.z === 1;
        break;
      case 'B':
        axis = new THREE.Vector3(0, 0, -1);
        filter = (c) => c.z === -1;
        break;
      case 'M':
        axis = new THREE.Vector3(-1, 0, 0); // M follows L direction
        filter = (c) => c.x === 0;
        break;
      case 'E':
        axis = new THREE.Vector3(0, -1, 0); // E follows D direction
        filter = (c) => c.y === 0;
        break;
      case 'S':
        axis = new THREE.Vector3(0, 0, 1); // S follows F direction
        filter = (c) => c.z === 0;
        break;
    }

    return { axis, angle: baseAngle, filter };
  }

  // Execute a move instantly without animation
  public applyMoveInstant(move: string): void {
    const { axis, angle, filter } = this.getMoveParameters(move);

    this.pivotGroup.position.set(0, 0, 0);
    this.pivotGroup.rotation.set(0, 0, 0);
    this.pivotGroup.quaternion.identity();

    const affected: CubieMeshInfo[] = [];
    for (const c of this.cubieMeshes) {
      if (filter(c.currentCoord)) {
        affected.push(c);
        this.pivotGroup.attach(c.mesh);
      }
    }

    this.pivotGroup.rotateOnAxis(axis, angle);
    this.pivotGroup.updateMatrixWorld(true);

    for (const c of affected) {
      this.cubeGroup.attach(c.mesh);
      this.snapCubie(c.mesh, c);
    }
  }

  // Animate a single move
  public animateMove(move: string, onComplete?: () => void): void {
    this.animationQueue.push({ move, onComplete });
    if (!this.isAnimating) {
      this.processNextAnimation();
    }
  }

  private processNextAnimation(): void {
    if (this.animationQueue.length === 0) {
      this.isAnimating = false;
      return;
    }

    this.isAnimating = true;
    const { move, onComplete } = this.animationQueue.shift()!;
    const { axis, angle, filter } = this.getMoveParameters(move);

    this.pivotGroup.position.set(0, 0, 0);
    this.pivotGroup.rotation.set(0, 0, 0);
    this.pivotGroup.quaternion.identity();

    const rotatingCubies: THREE.Group[] = [];
    for (const c of this.cubieMeshes) {
      if (filter(c.currentCoord)) {
        rotatingCubies.push(c.mesh);
        this.pivotGroup.attach(c.mesh);
      }
    }

    this.currentAnimation = {
      axis: axis.normalize(),
      targetAngle: angle,
      currentAngle: 0,
      cubies: rotatingCubies,
      onComplete,
    };
  }

  private lastHighlightConfig?: HighlightConfig;

  // Highlight and Orbit Glow updates
  public setHighlight(config: HighlightConfig): void {
    this.lastHighlightConfig = config;

    for (const c of this.cubieMeshes) {
      let isSelected = false;
      let isOrbit = false;
      let isFixed = false;
      let isAffected = false;

      if (config.selectedPieceType === c.pieceType && config.selectedPieceId === c.pieceId) {
        isSelected = true;
      }
      if (config.orbitPieces?.some((p) => p.type === c.pieceType && p.id === c.pieceId)) {
        isOrbit = true;
      }
      if (config.fixedPieces?.some((p) => p.type === c.pieceType && p.id === c.pieceId)) {
        isFixed = true;
      }
      if (config.affectedPieces?.some((p) => p.type === c.pieceType && p.id === c.pieceId)) {
        isAffected = true;
      }

      const outline = c.outlineMesh;
      const box = c.highlightBox;

      if (isSelected) {
        if (outline) {
          outline.visible = true;
          (outline.material as THREE.LineBasicMaterial).color.setHex(0xf59e0b); // Amber
          (outline.material as THREE.LineBasicMaterial).opacity = 1.0;
        }
        if (box) {
          box.visible = true;
          (box.material as THREE.MeshBasicMaterial).color.setHex(0xf59e0b);
          (box.material as THREE.MeshBasicMaterial).opacity = 0.32;
        }
        for (const mat of c.baseMaterials) {
          mat.emissive.setHex(0x78350f);
          mat.emissiveIntensity = 0.55;
        }
      } else if (isOrbit) {
        if (outline) {
          outline.visible = true;
          (outline.material as THREE.LineBasicMaterial).color.setHex(0x06b6d4); // Cyan
          (outline.material as THREE.LineBasicMaterial).opacity = 0.95;
        }
        if (box) {
          box.visible = true;
          (box.material as THREE.MeshBasicMaterial).color.setHex(0x06b6d4);
          (box.material as THREE.MeshBasicMaterial).opacity = 0.18;
        }
        for (const mat of c.baseMaterials) {
          mat.emissive.setHex(0x0e7490);
          mat.emissiveIntensity = 0.35;
        }
      } else if (isAffected) {
        if (outline) {
          outline.visible = true;
          (outline.material as THREE.LineBasicMaterial).color.setHex(0xec4899); // Pink
          (outline.material as THREE.LineBasicMaterial).opacity = 0.9;
        }
        if (box) {
          box.visible = true;
          (box.material as THREE.MeshBasicMaterial).color.setHex(0xec4899);
          (box.material as THREE.MeshBasicMaterial).opacity = 0.18;
        }
        for (const mat of c.baseMaterials) {
          mat.emissive.setHex(0x831843);
          mat.emissiveIntensity = 0.35;
        }
      } else if (isFixed) {
        if (outline) {
          outline.visible = true;
          (outline.material as THREE.LineBasicMaterial).color.setHex(0x22c55e); // Green
          (outline.material as THREE.LineBasicMaterial).opacity = 0.85;
        }
        if (box) {
          box.visible = true;
          (box.material as THREE.MeshBasicMaterial).color.setHex(0x22c55e);
          (box.material as THREE.MeshBasicMaterial).opacity = 0.15;
        }
        for (const mat of c.baseMaterials) {
          mat.emissive.setHex(0x14532d);
          mat.emissiveIntensity = 0.25;
        }
      } else {
        if (outline) outline.visible = false;
        if (box) box.visible = false;
        for (const mat of c.baseMaterials) {
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
        }
      }
    }

    if (config.showCycleArrows && config.cycleData && config.cycleData.length > 0) {
      this.drawCycleArrows(config.cycleData, config.explodedOffset ?? this.explodeFactor);
    } else {
      this.clearCycleArrows();
    }
  }

  private drawCycleArrows(cycles: DisjointCycle[], explodeFactor = this.explodeFactor): void {
    this.clearCycleArrows();

    const spacing = 1.0 + explodeFactor * 0.7;
    const placedNodes = new Set<string>();
    let cornerSwapIdx = 0;
    let edgeSwapIdx = 0;

    for (const cycle of cycles) {
      const len = cycle.elements.length;
      if (len <= 1) continue;

      const sampleAnchor = this.getSlotAnchorByName(cycle.elements[0], spacing);
      const isEdgeCycle = sampleAnchor?.kind === 'edge';
      const primaryColor = isEdgeCycle ? 0x22d3ee : 0xfbbf24;
      const emissiveColor = isEdgeCycle ? 0x0891b2 : 0xd97706;
      const swapTier = len === 2 ? (isEdgeCycle ? edgeSwapIdx++ : cornerSwapIdx++) : 0;

      for (const nodeName of cycle.elements) {
        if (placedNodes.has(nodeName)) continue;
        const nodeAnchor = this.getSlotAnchorByName(nodeName, spacing);
        if (!nodeAnchor) continue;
        placedNodes.add(nodeName);

        const nodeGeom = new THREE.SphereGeometry(0.068, 12, 12);
        const nodeMat = new THREE.MeshStandardMaterial({
          color: primaryColor,
          emissive: emissiveColor,
          emissiveIntensity: 0.45,
          roughness: 0.25,
          metalness: 0.1,
        });
        const nodeMesh = new THREE.Mesh(nodeGeom, nodeMat);
        nodeMesh.position.copy(nodeAnchor.pos);
        this.arrowsGroup.add(nodeMesh);
      }

      for (let i = 0; i < len; i++) {
        const fromName = cycle.elements[i];
        const toName = cycle.elements[(i + 1) % len];

        const fromAnchor = this.getSlotAnchorByName(fromName, spacing);
        const toAnchor = this.getSlotAnchorByName(toName, spacing);

        if (fromAnchor && toAnchor) {
          this.createCurvedArrow(
            fromAnchor.pos,
            toAnchor.pos,
            primaryColor,
            emissiveColor,
            len === 2,
            swapTier,
          );
        }
      }
    }
  }

  private getSlotAnchorByName(
    name: string,
    spacing = 1.0 + this.explodeFactor * 0.7,
  ): { pos: THREE.Vector3; kind: 'corner' | 'edge' } | null {
    const cornerInit = INITIAL_CORNERS.find((c) => c.name === name);
    if (cornerInit) {
      const offset = spacing + 0.56;
      return {
        kind: 'corner',
        pos: new THREE.Vector3(
          cornerInit.homePos.x * offset,
          cornerInit.homePos.y * offset,
          cornerInit.homePos.z * offset,
        ),
      };
    }

    const edgeInit = INITIAL_EDGES.find((e) => e.name === name);
    if (edgeInit) {
      const offset = spacing + 0.59;
      return {
        kind: 'edge',
        pos: new THREE.Vector3(
          edgeInit.homePos.x * offset,
          edgeInit.homePos.y * offset,
          edgeInit.homePos.z * offset,
        ),
      };
    }

    return null;
  }

  private createCurvedArrow(
    from: THREE.Vector3,
    to: THREE.Vector3,
    colorHex: number,
    emissiveHex: number,
    isBidirectional: boolean,
    swapTier = 0,
  ): void {
    const chord = new THREE.Vector3().subVectors(to, from);
    const chordLen = chord.length();
    if (chordLen < 0.001) return;

    const chordMid = new THREE.Vector3().addVectors(from, to).multiplyScalar(0.5);
    const outward = chordMid.clone();
    if (outward.lengthSq() < 0.01) {
      // Antipodal slot pair: pick deterministic orthogonal outward normal
      const fallbackAxis =
        Math.abs(chord.y / chordLen) < 0.9
          ? new THREE.Vector3(0, 1, 0)
          : new THREE.Vector3(1, 0, 0);
      outward.crossVectors(chord, fallbackAxis);
    }
    outward.normalize();

    const baseRadius = Math.max(from.length(), to.length());
    const desiredApex = outward
      .clone()
      .multiplyScalar(baseRadius + 0.24 + chordLen * 0.14 + Math.min(swapTier, 4) * 0.14);

    if (isBidirectional) {
      const side = new THREE.Vector3().crossVectors(chord, outward);
      if (side.lengthSq() > 0.0001) {
        side.normalize().multiplyScalar(0.26);
        desiredApex.add(side);
      }
    }

    // Solve quadratic Bezier control point so B(0.5) passes through desiredApex
    const control = desiredApex.clone().multiplyScalar(2).sub(chordMid);
    const fullCurve = new THREE.QuadraticBezierCurve3(from, control, to);

    // Trim start & end slightly so the cone base joins the tube cleanly outside anchor spheres
    const coneHeight = 0.24;
    const coneRadius = 0.088;
    const totalLen = Math.max(fullCurve.getLength(), 0.4);
    const tStart = Math.min(0.18, 0.085 / totalLen);
    const tEnd = Math.max(tStart + 0.15, 1.0 - 0.25 / totalLen);

    const trimmedPoints: THREE.Vector3[] = [];
    const segments = 24;
    for (let i = 0; i <= segments; i++) {
      const t = tStart + ((tEnd - tStart) * i) / segments;
      trimmedPoints.push(fullCurve.getPoint(t));
    }

    const tubeCurve = new THREE.CatmullRomCurve3(trimmedPoints);
    const tubeGeom = new THREE.TubeGeometry(tubeCurve, 22, 0.034, 10, false);
    const sharedMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: emissiveHex,
      emissiveIntensity: 0.42,
      roughness: 0.25,
      metalness: 0.15,
    });
    const tubeMesh = new THREE.Mesh(tubeGeom, sharedMat);
    this.arrowsGroup.add(tubeMesh);

    const tubeEnd = trimmedPoints[trimmedPoints.length - 1];
    const dir = new THREE.Vector3().subVectors(to, tubeEnd);
    if (dir.lengthSq() < 0.0001) {
      dir.copy(fullCurve.getTangent(tEnd));
    }
    dir.normalize();

    const coneGeom = new THREE.ConeGeometry(coneRadius, coneHeight, 14);
    const coneMat = sharedMat.clone();
    const cone = new THREE.Mesh(coneGeom, coneMat);
    // Position cone so its tip ends cleanly near the destination anchor without piercing it
    cone.position.copy(tubeEnd).addScaledVector(dir, coneHeight * 0.45);
    cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    this.arrowsGroup.add(cone);
  }

  private clearCycleArrows(): void {
    while (this.arrowsGroup.children.length > 0) {
      const child = this.arrowsGroup.children[0];
      this.arrowsGroup.remove(child);
      const mesh = child as THREE.Mesh;
      if (mesh.geometry) {
        mesh.geometry.dispose();
      }
      if (mesh.material) {
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material.dispose();
        }
      }
    }
  }

  private pointerDownPos = { x: 0, y: 0 };
  private pointerDownTarget: {
    face: FaceName;
    row: number;
    col: number;
    pieceType: 'corner' | 'edge' | 'center';
    pieceId: number;
    materialIndex: number;
    bodyMesh: THREE.Mesh;
    name: string;
    hitPoint: THREE.Vector3;
  } | null = null;

  public static isExteriorStickerFace(faceName: FaceName, coord: PieceCoord): boolean {
    switch (faceName) {
      case 'R':
        return coord.x === 1;
      case 'L':
        return coord.x === -1;
      case 'U':
        return coord.y === 1;
      case 'D':
        return coord.y === -1;
      case 'F':
        return coord.z === 1;
      case 'B':
        return coord.z === -1;
    }
  }

  private getStickerAtPointer(clientX: number, clientY: number) {
    if (!this.container || !this.renderer?.domElement) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (
      clientX < rect.left ||
      clientX > rect.right ||
      clientY < rect.top ||
      clientY > rect.bottom
    ) {
      return null;
    }

    const mouse = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, this.camera);

    // Only raycast against the actual body meshes of the cubies (child 0), ignoring outlineMesh and highlightBox
    const bodyMeshes: THREE.Mesh[] = [];
    for (const c of this.cubieMeshes) {
      const bm = c.mesh.children[0] as THREE.Mesh;
      if (bm) bodyMeshes.push(bm);
    }

    const intersects = raycaster.intersectObjects(bodyMeshes, false);
    if (intersects.length === 0) return null;

    const hit = intersects[0];
    const bodyMesh = hit.object as THREE.Mesh;
    const cubieGroup = bodyMesh.parent as THREE.Group;
    if (!cubieGroup || !cubieGroup.userData) return null;

    const info = this.cubieMeshes.find((cm) => cm.mesh === cubieGroup);
    if (!info || !hit.face) return null;

    const { pieceType, pieceId } = cubieGroup.userData;

    // Normal in world coordinates gives face orientation
    const normalMatrix = new THREE.Matrix3().getNormalMatrix(bodyMesh.matrixWorld);
    const worldNormal = hit.face.normal.clone().applyMatrix3(normalMatrix).normalize();

    let faceName: FaceName | null = null;
    if (Math.abs(worldNormal.y) > 0.55) {
      faceName = worldNormal.y > 0 ? 'U' : 'D';
    } else if (Math.abs(worldNormal.z) > 0.55) {
      faceName = worldNormal.z > 0 ? 'F' : 'B';
    } else if (Math.abs(worldNormal.x) > 0.55) {
      faceName = worldNormal.x > 0 ? 'R' : 'L';
    }

    if (!faceName) return null;

    // Determine material index from group or local normal
    let materialIndex = hit.face.materialIndex ?? -1;
    if (materialIndex < 0 && hit.face.normal) {
      const ln = hit.face.normal;
      if (ln.x > 0.5) materialIndex = 0;
      else if (ln.x < -0.5) materialIndex = 1;
      else if (ln.y > 0.5) materialIndex = 2;
      else if (ln.y < -0.5) materialIndex = 3;
      else if (ln.z > 0.5) materialIndex = 4;
      else if (ln.z < -0.5) materialIndex = 5;
    }

    // Reject hits on hidden internal cubie plastic walls (visible through gaps between cubies)
    const mats = Array.isArray(bodyMesh.material)
      ? (bodyMesh.material as THREE.MeshStandardMaterial[])
      : [];
    if (materialIndex < 0 || mats[materialIndex]?.userData?.['isSticker'] !== true) {
      return null;
    }

    const spacing = 1.0 + this.explodeFactor * 0.7;
    const x = info.currentCoord ? info.currentCoord.x : Math.round(cubieGroup.position.x / spacing);
    const y = info.currentCoord ? info.currentCoord.y : Math.round(cubieGroup.position.y / spacing);
    const z = info.currentCoord ? info.currentCoord.z : Math.round(cubieGroup.position.z / spacing);

    if (!RubiksCube3D.isExteriorStickerFace(faceName, { x, y, z })) {
      return null;
    }

    let row = 0;
    let col = 0;

    if (faceName === 'U') {
      row = z + 1;
      col = x + 1;
    } else if (faceName === 'D') {
      row = 1 - z;
      col = x + 1;
    } else if (faceName === 'F') {
      row = 1 - y;
      col = x + 1;
    } else if (faceName === 'B') {
      row = 1 - y;
      col = 1 - x;
    } else if (faceName === 'L') {
      row = 1 - y;
      col = z + 1;
    } else if (faceName === 'R') {
      row = 1 - y;
      col = 1 - z;
    }

    const name =
      pieceType === 'corner'
        ? INITIAL_CORNERS[pieceId]?.name || 'Corner'
        : pieceType === 'edge'
          ? INITIAL_EDGES[pieceId]?.name || 'Edge'
          : INITIAL_CENTERS[pieceId]?.name || 'Center';

    return {
      face: faceName,
      row,
      col,
      pieceType,
      pieceId,
      materialIndex,
      bodyMesh,
      name,
      hitPoint: hit.point.clone(),
    };
  }

  private handlePointerDown = (event: PointerEvent): void => {
    if (event.button !== 0 && event.button !== undefined) return;
    this.pointerDownPos = { x: event.clientX, y: event.clientY };
    this.pointerDownTarget = this.getStickerAtPointer(event.clientX, event.clientY);
    this.swipeTriggered = false;
    this.pointerDragExceededClickThreshold = false;
    this.orbitControlsIntercepted = false;

    // When swipe-to-turn is active and pointer is pressed on a cube sticker,
    // intercept the event in the capture phase so OrbitControls never initiates camera rotation,
    // ensuring the cube remains 100% frozen/motionless while the user swipes the layer
    if (this.enableSwipeToTurn && !this.isPaintMode && this.pointerDownTarget) {
      this.controls.enabled = false;
      this.orbitControlsIntercepted = true;
      event.stopImmediatePropagation();
    } else {
      this.controls.enabled = true;
    }
  };

  private handlePointerMove = (event: PointerEvent): void => {
    if (!this.pointerDownTarget && !this.swipeTriggered) return;

    const dx = event.clientX - this.pointerDownPos.x;
    const dy = event.clientY - this.pointerDownPos.y;
    const dist = Math.hypot(dx, dy);

    if (dist >= 10) {
      this.pointerDragExceededClickThreshold = true;
    }

    // In Paint Mode (or with swipe disabled), suppress small jitter moves < 10px so clicking
    // a sticker never nudges OrbitControls, while deliberate >= 10px drags orbit normally.
    if (this.isPaintMode || !this.enableSwipeToTurn) {
      if (!this.pointerDragExceededClickThreshold) {
        event.stopImmediatePropagation();
      }
      return;
    }

    if (this.swipeTriggered) {
      // Keep stopping propagation while pointer is still dragging after a swipe
      event.stopImmediatePropagation();
      return;
    }

    // Intercept event to prevent OrbitControls from moving camera
    event.stopImmediatePropagation();

    if (this.isAnimating) return;

    if (dist >= 18 && this.pointerDownTarget) {
      const move = this.getSwipeMove(
        this.pointerDownTarget,
        this.pointerDownPos.x,
        this.pointerDownPos.y,
        event.clientX,
        event.clientY,
      );

      if (move) {
        this.swipeTriggered = true;
        this.pointerDownTarget = null;
        // Keep this.controls.enabled = false until pointerup so camera never jerks
        if (this.onSwipeMove) {
          this.onSwipeMove(move);
        }
      }
    }
  };

  private handlePointerUp = (event: PointerEvent): void => {
    if (event.button !== 0 && event.button !== undefined) return;

    if (this.swipeTriggered) {
      event.stopImmediatePropagation();
      this.swipeTriggered = false;
      this.pointerDownTarget = null;
      this.pointerDragExceededClickThreshold = false;
      this.orbitControlsIntercepted = false;
      this.controls.enabled = true;
      return;
    }

    const target = this.pointerDownTarget;
    const wasIntercepted = this.orbitControlsIntercepted;
    const dragExceeded = this.pointerDragExceededClickThreshold;

    this.pointerDownTarget = null;
    this.pointerDragExceededClickThreshold = false;
    this.orbitControlsIntercepted = false;
    this.controls.enabled = true;

    // Only swallow pointerup if pointerdown was also intercepted from OrbitControls;
    // otherwise OrbitControls stays stuck in ROTATE and rotates after releasing clicks.
    if (wasIntercepted) {
      event.stopImmediatePropagation();
    }

    const dx = event.clientX - this.pointerDownPos.x;
    const dy = event.clientY - this.pointerDownPos.y;
    const dist = Math.hypot(dx, dy);

    // If pointer was dragged (including out and back), ignore click
    if (dragExceeded || dist > 10) {
      return;
    }

    if (target) {
      if (this.onStickerClick) {
        this.onStickerClick(target);
      }
      if (this.onPieceClick && target.pieceType !== 'center') {
        this.onPieceClick(target.pieceType, target.pieceId, target.name);
      }
    }
  };

  private handlePointerCancel = (): void => {
    this.controls.enabled = true;
    this.pointerDownTarget = null;
    this.swipeTriggered = false;
    this.pointerDragExceededClickThreshold = false;
    this.orbitControlsIntercepted = false;
  };

  private getSwipeMove(
    target: {
      face: FaceName;
      row: number;
      col: number;
      bodyMesh: THREE.Mesh;
      hitPoint?: THREE.Vector3;
    },
    startX: number,
    startY: number,
    endX: number,
    endY: number,
  ): StandardMove | null {
    const cubieGroup = target.bodyMesh.parent;
    if (!cubieGroup) return null;

    const cubieInfo = this.cubieMeshes.find((cm) => cm.mesh === cubieGroup);
    const coord = cubieInfo
      ? cubieInfo.currentCoord
      : {
          x: Math.round(cubieGroup.position.x),
          y: Math.round(cubieGroup.position.y),
          z: Math.round(cubieGroup.position.z),
        };

    const { x, y, z } = coord;
    const face = target.face;

    // Determine all candidate slice moves that rotate along the surface of this face
    const candidateMoves: StandardMove[] = [];
    if (face === 'F' || face === 'B') {
      // In-plane axes are Y (horizontal layers U, E, D) and X (vertical layers R, M, L)
      if (y === 1) candidateMoves.push('U', "U'");
      else if (y === -1) candidateMoves.push('D', "D'");
      else candidateMoves.push('E', "E'");

      if (x === 1) candidateMoves.push('R', "R'");
      else if (x === -1) candidateMoves.push('L', "L'");
      else candidateMoves.push('M', "M'");
    } else if (face === 'R' || face === 'L') {
      // In-plane axes are Y (horizontal layers U, E, D) and Z (vertical layers F, S, B)
      if (y === 1) candidateMoves.push('U', "U'");
      else if (y === -1) candidateMoves.push('D', "D'");
      else candidateMoves.push('E', "E'");

      if (z === 1) candidateMoves.push('F', "F'");
      else if (z === -1) candidateMoves.push('B', "B'");
      else candidateMoves.push('S', "S'");
    } else if (face === 'U' || face === 'D') {
      // In-plane axes are X (vertical layers R, M, L) and Z (horizontal layers F, S, B)
      if (x === 1) candidateMoves.push('R', "R'");
      else if (x === -1) candidateMoves.push('L', "L'");
      else candidateMoves.push('M', "M'");

      if (z === 1) candidateMoves.push('F', "F'");
      else if (z === -1) candidateMoves.push('B', "B'");
      else candidateMoves.push('S', "S'");
    }

    const rect = this.renderer.domElement.getBoundingClientRect();
    const width = rect.width || 600;
    const height = rect.height || 500;

    const drag = new THREE.Vector2(endX - startX, endY - startY);
    if (drag.lengthSq() < 1e-4) return null;
    drag.normalize();

    const p0 = target.hitPoint ? target.hitPoint.clone() : new THREE.Vector3(x, y, z);
    const ndc0 = p0.clone().project(this.camera);
    const s0 = new THREE.Vector2((ndc0.x * 0.5 + 0.5) * width, (-(ndc0.y * 0.5) + 0.5) * height);

    let bestMove: StandardMove | null = null;
    let bestDot = -Infinity;

    // Project each candidate move's instantaneous 3D tangent vector onto the 2D screen
    for (const moveName of candidateMoves) {
      const { axis, angle } = this.getMoveParameters(moveName);
      const dt = 0.05 * Math.sign(angle);
      const q = new THREE.Quaternion().setFromAxisAngle(axis.clone().normalize(), dt);
      const p1 = p0.clone().applyQuaternion(q);

      const ndc1 = p1.clone().project(this.camera);
      const s1 = new THREE.Vector2((ndc1.x * 0.5 + 0.5) * width, (-(ndc1.y * 0.5) + 0.5) * height);

      const moveScreenDir = new THREE.Vector2().subVectors(s1, s0);
      const len = moveScreenDir.length();
      if (len < 1e-4) continue;
      moveScreenDir.normalize();

      const dot = drag.dot(moveScreenDir);
      if (dot > bestDot) {
        bestDot = dot;
        bestMove = moveName;
      }
    }

    // Only trigger if swipe is well-aligned with the layer movement
    return bestDot > 0.25 ? bestMove : null;
  }

  public handleResize = (): void => {
    if (!this.container) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (width <= 0 || height <= 0) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  public focusFace(face: FaceName): void {
    const positions: Record<FaceName, [number, number, number]> = {
      F: [4.2, 3.6, 5.0],
      R: [5.0, 3.6, -4.2],
      B: [-4.2, 3.6, -5.0],
      L: [-5.0, 3.6, 4.2],
      U: [0.01, 6.8, 0.8],
      D: [0.01, -6.8, 0.8],
    };
    const [x, y, z] = positions[face] ?? positions.F;
    this.camera.position.set(x, y, z);
    this.controls.target.set(0, 0, 0);
    this.controls.update();
  }

  public resetCamera(): void {
    this.focusFace('F');
  }

  private animate(): void {
    this.animationFrameId = requestAnimationFrame(this.animate);

    if (this.currentAnimation) {
      const anim = this.currentAnimation;
      const step = Math.sign(anim.targetAngle) * this.animationSpeed;
      const remaining = anim.targetAngle - anim.currentAngle;

      if (Math.abs(remaining) <= Math.abs(step)) {
        // Complete the exact rotation
        this.pivotGroup.rotateOnAxis(anim.axis, remaining);
        this.pivotGroup.updateMatrixWorld(true);

        // Re-attach to cubeGroup and snap
        for (const cubie of anim.cubies) {
          this.cubeGroup.attach(cubie);
          const info = this.cubieMeshes.find((cm) => cm.mesh === cubie);
          if (info) {
            this.snapCubie(cubie, info);
          }
        }

        const callback = anim.onComplete;
        this.currentAnimation = null;
        this.isAnimating = this.animationQueue.length > 0;
        if (callback) callback();

        this.processNextAnimation();
      } else {
        anim.currentAngle += step;
        this.pivotGroup.rotateOnAxis(anim.axis, step);
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  public resize(): void {
    this.handleResize();
  }

  public destroy(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown, {
      capture: true,
    });
    window.removeEventListener('pointermove', this.handlePointerMove, { capture: true });
    window.removeEventListener('pointerup', this.handlePointerUp, { capture: true });
    window.removeEventListener('pointercancel', this.handlePointerCancel, { capture: true });
    this.controls.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement) {
      this.renderer.domElement.parentElement.removeChild(this.renderer.domElement);
    }
  }
}
