import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {EntityType, FactionId} from '@/domain/game/types';
import {HEX_RADIUS} from '@/domain/hex/hexCoordinates';
import {
  createMaterialLibrary,
  type TabletopMaterialLibrary,
} from '@/infrastructure/three/materials';
import {
  FigurineFactory,
  type FigurineHandle,
} from '@/infrastructure/three/figurineFactory';

const TILE_HEIGHT = 0.28;
const TILE_GAP_SCALE = 0.965;
const SQRT_3 = Math.sqrt(3);
const HALF_SQRT_3 = SQRT_3 / 2;

// Exact in-game 3D orthographic diorama tilt (~56°, matching cameraRig.ts MAX_POLAR_3D / SHOWCASE_POLAR_3D)
const CAMERA_POLAR = 0.96;
const CAMERA_DISTANCE = 18;
const FRUSTUM_HEIGHT = 3.85;

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function easeOutCubic(t: number): number {
  const u = Math.max(0, Math.min(1, t));
  return 1 - (1 - u) * (1 - u) * (1 - u);
}

function easeOutBack(t: number, overshoot = 1.45): number {
  const u = Math.max(0, Math.min(1, t));
  const c3 = overshoot + 1;
  return 1 + c3 * Math.pow(u - 1, 3) + overshoot * Math.pow(u - 1, 2);
}

interface HexSlot {
  tileGroup: THREE.Group;
  pieceGroup: THREE.Group;
  handle: FigurineHandle;
  hexStartSec: number;
  pieceStartSec: number;
  tapStartSec: number;
}

interface PulseRing {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  phaseOffset: number;
}

/**
 * Self-contained 3D orthographic Three.js diorama for the Fisle loading screen.
 * Uses the exact same hex prism geometry, TabletopMaterialLibrary, FigurineFactory,
 * studio lighting, and orthographic tilt as the real in-game 3D board.
 */
export class LoadingDiorama3D {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.OrthographicCamera;
  private readonly envTexture: THREE.Texture;
  private readonly materials: TabletopMaterialLibrary;
  private readonly factory: FigurineFactory;
  private readonly ownGeos: THREE.BufferGeometry[] = [];
  private readonly ownMats: THREE.Material[] = [];

  private readonly islandGroup = new THREE.Group();
  private readonly hexSlots: HexSlot[] = [];
  private readonly pulseRings: PulseRing[] = [];
  private readonly isSoftwareGl: boolean;
  private readonly reducedMotion: boolean;
  private readonly canvas: HTMLCanvasElement;
  private readonly onContextLost: (e: Event) => void;

  private disposed = false;
  private rafId = 0;
  private timerId = 0;
  private elapsedSec = 0;
  private lastTickMs = 0;

  constructor(
    canvas: HTMLCanvasElement,
    width: number,
    height: number,
    reducedMotion: boolean,
  ) {
    this.canvas = canvas;
    this.reducedMotion = reducedMotion;
    this.isSoftwareGl = detectSoftwareWebGL();

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: !this.isSoftwareGl,
      powerPreference: 'default',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = !this.isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer = renderer;

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = this.envTexture;
    pmrem.dispose();
    this.scene = scene;

    const aspect = Math.max(0.5, width / Math.max(1, height));
    const halfH = FRUSTUM_HEIGHT / 2;
    const halfW = halfH * aspect;
    const camera = new THREE.OrthographicCamera(
      -halfW,
      halfW,
      halfH,
      -halfH,
      0.5,
      80,
    );
    camera.position.set(
      0,
      CAMERA_DISTANCE * Math.cos(CAMERA_POLAR) + 0.45,
      CAMERA_DISTANCE * Math.sin(CAMERA_POLAR),
    );
    camera.lookAt(0, 0.48, -0.05);
    camera.updateProjectionMatrix();
    this.camera = camera;

    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    this.materials = createMaterialLibrary(maxAniso);
    this.factory = new FigurineFactory(this.materials);

    this.setupLighting();
    this.buildDiorama();
    this.scene.add(this.islandGroup);

    this.onContextLost = (e: Event) => {
      e.preventDefault();
      this.stopLoop();
    };
    canvas.addEventListener('webglcontextlost', this.onContextLost, false);

    this.elapsedSec = 0;
    this.lastTickMs = performance.now();

    if (this.reducedMotion) {
      this.applyAnimationFrame(3.0, 0);
      this.renderer.render(this.scene, this.camera);
    } else {
      this.applyAnimationFrame(0, 0);
      this.renderer.render(this.scene, this.camera);
      this.scheduleNextTick();
    }
  }

  private trackGeo<T extends THREE.BufferGeometry>(geo: T): T {
    this.ownGeos.push(geo);
    return geo;
  }

  private trackMat<T extends THREE.Material>(mat: T): T {
    this.ownMats.push(mat);
    return mat;
  }

  private setupLighting(): void {
    const keyLight = new THREE.DirectionalLight('#fff4de', 2.15);
    keyLight.position.set(8.5, 13.5, 6.8);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.left = -3.8;
    keyLight.shadow.camera.right = 3.8;
    keyLight.shadow.camera.top = 3.8;
    keyLight.shadow.camera.bottom = -3.8;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 36;
    keyLight.shadow.bias = -0.0006;
    keyLight.shadow.normalBias = 0.022;
    this.scene.add(keyLight);

    const hemi = new THREE.HemisphereLight('#bfd9f5', '#3d4c5c', 0.95);
    this.scene.add(hemi);

    const rimLight = new THREE.DirectionalLight('#9cc9f7', 0.62);
    rimLight.position.set(-6.5, 5.2, -5.8);
    this.scene.add(rimLight);
  }

  private buildDiorama(): void {
    // Exact in-game hex prism geometry (pointy-top CylinderGeometry with 6 sides)
    const hexGeo = this.trackGeo(
      new THREE.CylinderGeometry(
        HEX_RADIUS * TILE_GAP_SCALE,
        HEX_RADIUS * TILE_GAP_SCALE * 1.018,
        TILE_HEIGHT,
        6,
      ),
    );
    hexGeo.translate(0, TILE_HEIGHT / 2, 0);

    const tileMats = [
      this.materials.tileSideByFaction[FactionId.EMERALD],
      this.materials.tileTopByFaction[FactionId.EMERALD],
      this.materials.tileSideByFaction[FactionId.EMERALD],
    ];

    // Subtle dark tabletop rim around each hex base for crisp silhouette separation
    const rimGeo = this.trackGeo(
      new THREE.CylinderGeometry(
        HEX_RADIUS * 0.99,
        HEX_RADIUS * 1.01,
        0.045,
        6,
      ),
    );
    rimGeo.translate(0, 0.022, 0);
    const rimMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#1b2b20',
        roughness: 0.95,
        metalness: 0.04,
      }),
    );

    // Soft grounding contact shadow under the 3-hex cluster
    const shadowDisc = new THREE.Mesh(
      this.trackGeo(new THREE.CircleGeometry(2.35, 36)),
      this.trackMat(
        new THREE.ShadowMaterial({
          opacity: 0.34,
        }),
      ),
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.set(0, -0.02, 0.05);
    shadowDisc.receiveShadow = true;
    this.scene.add(shadowDisc);

    // 3 exact adjacent pointy-top hexes centered around (0, 0)
    const specs: Array<{
      x: number;
      z: number;
      entity: EntityType;
      rotY: number;
      hexStartSec: number;
      pieceStartSec: number;
    }> = [
      {
        // Top-Center: Beacon
        x: 0,
        z: -1.0,
        entity: EntityType.BEACON,
        rotY: 0.38,
        hexStartSec: 0.02,
        pieceStartSec: 0.24,
      },
      {
        // Bottom-Left: Farm
        x: -HALF_SQRT_3,
        z: 0.5,
        entity: EntityType.FARM,
        rotY: 0.22,
        hexStartSec: 0.1,
        pieceStartSec: 0.54,
      },
      {
        // Bottom-Right: Spearman
        x: HALF_SQRT_3,
        z: 0.5,
        entity: EntityType.SPEARMAN,
        rotY: -0.2,
        hexStartSec: 0.18,
        pieceStartSec: 0.84,
      },
    ];

    for (const spec of specs) {
      const tileGroup = new THREE.Group();
      tileGroup.position.set(spec.x, 0, spec.z);

      const rimMesh = new THREE.Mesh(rimGeo, rimMat);
      rimMesh.receiveShadow = true;
      tileGroup.add(rimMesh);

      const tileMesh = new THREE.Mesh(hexGeo, tileMats);
      tileMesh.castShadow = !this.isSoftwareGl;
      tileMesh.receiveShadow = true;
      tileGroup.add(tileMesh);

      const handle = this.factory.createFigurine(
        spec.entity,
        FactionId.EMERALD,
        17,
      );
      if (!handle) continue;

      const pieceGroup = new THREE.Group();
      pieceGroup.position.set(0, TILE_HEIGHT, 0);
      handle.group.rotation.y = spec.rotY;
      handle.group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.castShadow = !this.isSoftwareGl;
          obj.receiveShadow = true;
        }
      });
      pieceGroup.add(handle.group);
      tileGroup.add(pieceGroup);

      // Add 3D expanding ice-cyan radar signal rings around the Beacon's crystal
      if (spec.entity === EntityType.BEACON) {
        const pulseGeo = this.trackGeo(new THREE.RingGeometry(0.24, 0.3, 28));
        pulseGeo.rotateX(-Math.PI / 2);
        for (let i = 0; i < 2; i++) {
          const pulseMat = this.trackMat(
            new THREE.MeshBasicMaterial({
              color: i === 0 ? '#38bdf8' : '#7dd3fc',
              transparent: true,
              opacity: 0,
              depthWrite: false,
              side: THREE.DoubleSide,
              toneMapped: false,
            }),
          );
          const ringMesh = new THREE.Mesh(pulseGeo, pulseMat);
          ringMesh.position.set(0, 1.03, 0);
          ringMesh.renderOrder = 8;
          pieceGroup.add(ringMesh);
          this.pulseRings.push({
            mesh: ringMesh,
            material: pulseMat,
            phaseOffset: i * 0.5,
          });
        }
      }

      this.islandGroup.add(tileGroup);
      this.hexSlots.push({
        tileGroup,
        pieceGroup,
        handle,
        hexStartSec: spec.hexStartSec,
        pieceStartSec: spec.pieceStartSec,
        tapStartSec: spec.pieceStartSec + 0.28,
      });
    }
  }

  public resize(width: number, height: number): void {
    if (this.disposed || width <= 0 || height <= 0) return;
    const aspect = Math.max(0.5, width / height);
    const halfH = FRUSTUM_HEIGHT / 2;
    const halfW = halfH * aspect;
    this.camera.left = -halfW;
    this.camera.right = halfW;
    this.camera.top = halfH;
    this.camera.bottom = -halfH;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    this.renderer.render(this.scene, this.camera);
  }

  private applyAnimationFrame(elapsedSec: number, dt: number): void {
    // Subtle island hover + gentle turntable breath after pieces settle
    const settleFactor = easeOutCubic((elapsedSec - 1.1) / 0.6);
    if (!this.reducedMotion) {
      this.islandGroup.position.y =
        Math.sin(elapsedSec * 1.85) * 0.042 * settleFactor;
      this.islandGroup.rotation.y =
        Math.sin(elapsedSec * 0.72) * 0.08 * settleFactor;
    } else {
      this.islandGroup.position.y = 0;
      this.islandGroup.rotation.y = 0;
    }

    for (const slot of this.hexSlots) {
      // 1. Hex tile rise-in
      const hexProgress = this.reducedMotion
        ? 1
        : Math.max(0, Math.min(1, (elapsedSec - slot.hexStartSec) / 0.34));
      const hexEase = easeOutCubic(hexProgress);

      // Subtle tactile press-down tap when the 3D piece lands on the hex
      let tapOffset = 0;
      if (!this.reducedMotion && elapsedSec >= slot.tapStartSec) {
        const tapT = (elapsedSec - slot.tapStartSec) / 0.28;
        if (tapT < 1) {
          tapOffset = -Math.sin(tapT * Math.PI) * 0.07;
        }
      }

      slot.tileGroup.visible = hexProgress > 0.001;
      slot.tileGroup.position.y = (1 - hexEase) * -0.85 + tapOffset;
      const tileScale = 0.76 + 0.24 * hexEase;
      slot.tileGroup.scale.setScalar(tileScale);

      // 2. 3D piece drop-and-bounce onto the hex top surface
      const pieceProgress = this.reducedMotion
        ? 1
        : Math.max(0, Math.min(1, (elapsedSec - slot.pieceStartSec) / 0.44));
      slot.pieceGroup.visible = pieceProgress > 0.001;
      if (pieceProgress > 0.001) {
        const dropEase = easeOutBack(pieceProgress, 1.35);
        const dropY = Math.max(0, (1 - easeOutCubic(pieceProgress)) * 1.48);
        slot.pieceGroup.position.y = TILE_HEIGHT + dropY;

        // Tactile squash-and-stretch right at landing
        const landPhase = Math.max(0, Math.min(1, (pieceProgress - 0.55) / 0.45));
        const squash =
          pieceProgress < 1
            ? Math.sin(landPhase * Math.PI) * 0.08
            : 0;
        const baseScale = Math.min(1.04, 0.7 + 0.3 * dropEase);
        slot.pieceGroup.scale.set(
          baseScale * (1 + squash),
          baseScale * (1 - squash),
          baseScale * (1 + squash),
        );
      }

      // 3. Real 3D sub-part motion (Farm windmill blades & Beacon ice-cyan crystal)
      if (!this.reducedMotion && dt > 0) {
        if (slot.handle.windmillRotor) {
          slot.handle.windmillRotor.rotation.z -= dt * 1.5;
        }
        if (slot.handle.lanternCore) {
          slot.handle.lanternCore.rotation.y += dt * 1.35;
        }
      }
    }

    // 4. 3D expanding ice-cyan radar pulse rings from Beacon's crystal
    const beaconLandedSec = 0.58;
    for (const ring of this.pulseRings) {
      if (this.reducedMotion) {
        ring.mesh.scale.setScalar(1.6);
        ring.material.opacity = 0.26;
        continue;
      }
      if (elapsedSec < beaconLandedSec) {
        ring.material.opacity = 0;
        continue;
      }
      const cycle = ((elapsedSec - beaconLandedSec) / 2.1 + ring.phaseOffset) % 1;
      const radiusScale = 0.65 + cycle * 2.5;
      ring.mesh.scale.setScalar(radiusScale);
      ring.material.opacity = (1 - cycle) * (1 - cycle) * 0.65;
    }
  }

  private afterSoftwareDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          this.timerId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.timerId = window.setTimeout(cb, 65);
        }
      };
      this.timerId = window.setTimeout(poll, 5);
    } else {
      this.timerId = window.setTimeout(cb, 75);
    }
  }

  private scheduleNextTick(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterSoftwareDraw(this.tick);
    } else {
      this.rafId = requestAnimationFrame(this.tick);
    }
  }

  private readonly tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0, (now - this.lastTickMs) / 1000));
    this.lastTickMs = now;
    this.elapsedSec += dt;

    this.applyAnimationFrame(this.elapsedSec, dt);
    this.renderer.render(this.scene, this.camera);
    this.scheduleNextTick();
  };

  private stopLoop(): void {
    cancelAnimationFrame(this.rafId);
    window.clearTimeout(this.timerId);
    this.rafId = 0;
    this.timerId = 0;
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.stopLoop();
    this.canvas.removeEventListener('webglcontextlost', this.onContextLost);
    this.ownGeos.forEach((g) => g.dispose());
    this.ownMats.forEach((m) => m.dispose());
    this.materials.dispose();
    this.envTexture.dispose();
    this.renderer.dispose();
  }
}
