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

// Exact in-game 3D orthographic diorama tilt (~55°, matching cameraRig.ts)
const CAMERA_POLAR = 0.96;
const CAMERA_DISTANCE = 18;
const FRUSTUM_HEIGHT = 4.15;

// Choreographed placement & light timeline (seconds)
const BEACON_DROP_START = 0.34;
const FARM_DROP_START = 0.92;
const UNIT_DROP_START = 1.5;
const PIECE_DROP_DURATION = 0.5;
const BEACON_LIGHT_START = BEACON_DROP_START + 0.38;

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
  landingRing: THREE.Mesh;
  landingRingMat: THREE.MeshBasicMaterial;
  handle: FigurineHandle;
  hexStartSec: number;
  pieceStartSec: number;
  landSec: number;
}

interface PulseRing {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  phaseOffset: number;
}

/**
 * Self-contained 3D orthographic Three.js diorama for the Fisle loading screen.
 * Choreographs 3 tabletop emerald hex tiles rising in, sequential drop-in placement
 * of Beacon, Farm, and Spearman with landing shockwaves and hex recoil taps,
 * plus live 3D Beacon point-light illumination, sweeping volumetric searchlight beams,
 * pulsing ice-cyan radar rings, and spinning windmill blades.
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

  // Beacon live illumination actors
  private beaconPointLight: THREE.PointLight | null = null;
  private beaconBeamPivot: THREE.Group | null = null;
  private beaconBeamMats: THREE.MeshBasicMaterial[] = [];
  private beaconHaloMesh: THREE.Mesh | null = null;
  private beaconHaloMat: THREE.MeshBasicMaterial | null = null;

  private readonly isSoftwareGl: boolean;
  private readonly canvas: HTMLCanvasElement;
  private readonly onContextLost: (e: Event) => void;

  private disposed = false;
  private rafId = 0;
  private timerId = 0;
  private elapsedSec = 0;
  private lastTickMs = 0;

  constructor(canvas: HTMLCanvasElement, width: number, height: number) {
    this.canvas = canvas;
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
    const roomEnv = new RoomEnvironment();
    this.envTexture = pmrem.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();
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
      CAMERA_DISTANCE * Math.cos(CAMERA_POLAR) + 0.5,
      CAMERA_DISTANCE * Math.sin(CAMERA_POLAR),
    );
    camera.lookAt(0, 0.52, -0.05);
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

    this.applyAnimationFrame(0, 0);
    this.renderer.render(this.scene, this.camera);
    this.scheduleNextTick();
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
    const keyLight = new THREE.DirectionalLight('#fff4de', 2.05);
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

    const hemi = new THREE.HemisphereLight('#bfd9f5', '#3d4c5c', 0.92);
    this.scene.add(hemi);

    const rimLight = new THREE.DirectionalLight('#9cc9f7', 0.6);
    rimLight.position.set(-6.5, 5.2, -5.8);
    this.scene.add(rimLight);
  }

  private buildDiorama(): void {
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

    const landingRingGeo = this.trackGeo(
      new THREE.RingGeometry(0.46, 0.62, 6),
    );
    landingRingGeo.rotateX(-Math.PI / 2);
    landingRingGeo.rotateY(Math.PI / 6);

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

    const specs: Array<{
      x: number;
      z: number;
      entity: EntityType;
      rotY: number;
      hexStartSec: number;
      pieceStartSec: number;
      ringColor: string;
    }> = [
      {
        x: 0,
        z: -1.0,
        entity: EntityType.BEACON,
        rotY: 0.38,
        hexStartSec: 0.02,
        pieceStartSec: BEACON_DROP_START,
        ringColor: '#38bdf8',
      },
      {
        x: -HALF_SQRT_3,
        z: 0.5,
        entity: EntityType.FARM,
        rotY: 0.22,
        hexStartSec: 0.1,
        pieceStartSec: FARM_DROP_START,
        ringColor: '#fde047',
      },
      {
        x: HALF_SQRT_3,
        z: 0.5,
        entity: EntityType.SPEARMAN,
        rotY: -0.2,
        hexStartSec: 0.18,
        pieceStartSec: UNIT_DROP_START,
        ringColor: '#86efac',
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

      // Placement impact shockwave hex ring on the tile top face
      const landingRingMat = this.trackMat(
        new THREE.MeshBasicMaterial({
          color: spec.ringColor,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          side: THREE.DoubleSide,
          toneMapped: false,
        }),
      );
      const landingRing = new THREE.Mesh(landingRingGeo, landingRingMat);
      landingRing.position.set(0, TILE_HEIGHT + 0.015, 0);
      landingRing.renderOrder = 6;
      tileGroup.add(landingRing);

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

      // Live 3D Beacon Light Effects: PointLight + Sweeping Searchlight Cones + Crystal Halo + Radar Rings
      if (spec.entity === EntityType.BEACON) {
        const pointLight = new THREE.PointLight('#38bdf8', 0, 5.8, 1.5);
        pointLight.position.set(0, 1.08, 0);
        pieceGroup.add(pointLight);
        this.beaconPointLight = pointLight;

        // Soft glowing spherical aura around the crystal core
        const haloMat = this.trackMat(
          new THREE.MeshBasicMaterial({
            color: '#7dd3fc',
            transparent: true,
            opacity: 0,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            toneMapped: false,
          }),
        );
        const haloMesh = new THREE.Mesh(
          this.trackGeo(new THREE.SphereGeometry(0.32, 16, 12)),
          haloMat,
        );
        haloMesh.position.set(0, 1.03, 0);
        haloMesh.renderOrder = 7;
        pieceGroup.add(haloMesh);
        this.beaconHaloMesh = haloMesh;
        this.beaconHaloMat = haloMat;

        // Dual sweeping 3D lighthouse searchlight beams rotating 360° from the lantern
        const beamPivot = new THREE.Group();
        beamPivot.position.set(0, 1.03, 0);
        const beamGeo = this.trackGeo(
          new THREE.ConeGeometry(0.46, 2.35, 16, 1, true),
        );
        // Put cone tip at lantern origin and point outward along +Z
        beamGeo.translate(0, -1.175, 0);
        beamGeo.rotateX(Math.PI / 2);

        for (let b = 0; b < 2; b++) {
          const beamMat = this.trackMat(
            new THREE.MeshBasicMaterial({
              color: b === 0 ? '#7dd3fc' : '#38bdf8',
              transparent: true,
              opacity: 0,
              depthWrite: false,
              side: THREE.DoubleSide,
              blending: THREE.AdditiveBlending,
              toneMapped: false,
            }),
          );
          const beamMesh = new THREE.Mesh(beamGeo, beamMat);
          beamMesh.rotation.y = b * Math.PI;
          beamMesh.rotation.x = 0.14;
          beamMesh.renderOrder = 8;
          beamPivot.add(beamMesh);
          this.beaconBeamMats.push(beamMat);
        }
        pieceGroup.add(beamPivot);
        this.beaconBeamPivot = beamPivot;

        // Expanding 3D horizontal radar pulse rings around the crystal
        const pulseGeo = this.trackGeo(new THREE.RingGeometry(0.24, 0.34, 32));
        pulseGeo.rotateX(-Math.PI / 2);
        for (let i = 0; i < 2; i++) {
          const pulseMat = this.trackMat(
            new THREE.MeshBasicMaterial({
              color: i === 0 ? '#7dd3fc' : '#38bdf8',
              transparent: true,
              opacity: 0,
              depthWrite: false,
              side: THREE.DoubleSide,
              blending: THREE.AdditiveBlending,
              toneMapped: false,
            }),
          );
          const ringMesh = new THREE.Mesh(pulseGeo, pulseMat);
          ringMesh.position.set(0, 1.03, 0);
          ringMesh.renderOrder = 9;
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
        landingRing,
        landingRingMat,
        handle,
        hexStartSec: spec.hexStartSec,
        pieceStartSec: spec.pieceStartSec,
        landSec: spec.pieceStartSec + PIECE_DROP_DURATION * 0.72,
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
    // Gentle hover + subtle turntable breath once pieces have landed
    const settleFactor = easeOutCubic((elapsedSec - 1.85) / 0.65);
    this.islandGroup.position.y =
      Math.sin(elapsedSec * 1.85) * 0.042 * settleFactor;
    this.islandGroup.rotation.y =
      Math.sin(elapsedSec * 0.72) * 0.085 * settleFactor;

    for (const slot of this.hexSlots) {
      // 1. Hex tile rise-in
      const hexProgress = Math.max(
        0,
        Math.min(1, (elapsedSec - slot.hexStartSec) / 0.34),
      );
      const hexEase = easeOutCubic(hexProgress);

      // Tactile hex press-down recoil right as its piece lands
      let tapOffset = 0;
      if (elapsedSec >= slot.landSec) {
        const tapT = (elapsedSec - slot.landSec) / 0.28;
        if (tapT < 1) {
          tapOffset = -Math.sin(tapT * Math.PI) * 0.09;
        }
      }

      slot.tileGroup.visible = hexProgress > 0.001;
      slot.tileGroup.position.y = (1 - hexEase) * -0.95 + tapOffset;
      slot.tileGroup.scale.setScalar(0.74 + 0.26 * hexEase);

      // 2. Dramatic sequential 3D piece drop-in placement with bounce + squash-and-stretch
      const pieceProgress = Math.max(
        0,
        Math.min(1, (elapsedSec - slot.pieceStartSec) / PIECE_DROP_DURATION),
      );
      slot.pieceGroup.visible = pieceProgress > 0.001;
      if (pieceProgress > 0.001) {
        // Fast gravity drop in first 72%, crisp bounce rebound in remaining 28%
        let dropY = 0;
        let squash = 0;
        if (pieceProgress < 0.72) {
          const fallT = pieceProgress / 0.72;
          dropY = (1 - fallT * fallT) * 2.15;
          squash = -fallT * 0.08; // Slight vertical stretch while falling
        } else {
          const bounceT = (pieceProgress - 0.72) / 0.28;
          dropY = Math.sin(bounceT * Math.PI) * 0.14;
          squash = Math.sin(bounceT * Math.PI) * 0.14; // Squash on impact!
        }
        const scalePop = Math.min(1.02, 0.55 + 0.45 * easeOutBack(pieceProgress, 1.25));
        slot.pieceGroup.position.y = TILE_HEIGHT + dropY;
        slot.pieceGroup.scale.set(
          scalePop * (1 + squash),
          scalePop * (1 - squash * 0.85),
          scalePop * (1 + squash),
        );
      }

      // 3. Placement impact shockwave ring expanding across the hex surface
      if (elapsedSec >= slot.landSec) {
        const ringT = (elapsedSec - slot.landSec) / 0.52;
        if (ringT < 1) {
          slot.landingRing.visible = true;
          slot.landingRing.scale.setScalar(0.65 + easeOutCubic(ringT) * 1.15);
          slot.landingRingMat.opacity = (1 - ringT) * 0.85;
        } else {
          slot.landingRing.visible = false;
          slot.landingRingMat.opacity = 0;
        }
      } else {
        slot.landingRing.visible = false;
        slot.landingRingMat.opacity = 0;
      }

      // 4. Live 3D sub-part motion (Farm windmill blades ramp up after landing; Beacon crystal spins)
      if (dt > 0) {
        if (slot.handle.windmillRotor && elapsedSec >= slot.landSec) {
          const spinRamp = easeOutCubic((elapsedSec - slot.landSec) / 0.45);
          slot.handle.windmillRotor.rotation.z -= dt * (0.4 + 1.55 * spinRamp);
        }
        if (slot.handle.lanternCore) {
          slot.handle.lanternCore.rotation.y += dt * 1.65;
        }
      }
    }

    // 5. Beacon Illumination Choreography: Ignition Flare + Sweeping Searchlight Beams + Pulse Rings
    const lightAge = elapsedSec - BEACON_LIGHT_START;
    const ignite = easeOutCubic(lightAge / 0.42);
    const pulseWave = 0.5 + 0.5 * Math.sin(Math.max(0, lightAge) * 4.2);

    if (this.beaconPointLight) {
      // Bright ignition flash tapering into a living breathing cyan glow on all 3 hexes
      const flash =
        lightAge > 0 && lightAge < 0.65
          ? Math.sin((lightAge / 0.65) * Math.PI) * 3.4
          : 0;
      this.beaconPointLight.intensity =
        ignite * (2.6 + pulseWave * 1.2) + flash;
    }

    if (this.beaconHaloMesh && this.beaconHaloMat) {
      this.beaconHaloMesh.visible = ignite > 0.01;
      const haloScale = 0.85 + pulseWave * 0.32;
      this.beaconHaloMesh.scale.setScalar(haloScale * ignite);
      this.beaconHaloMat.opacity = ignite * (0.34 + pulseWave * 0.24);
    }

    if (this.beaconBeamPivot) {
      this.beaconBeamPivot.visible = ignite > 0.01;
      if (dt > 0 && ignite > 0.01) {
        this.beaconBeamPivot.rotation.y += dt * 1.45;
      }
      const beamOpacity = ignite * (0.18 + pulseWave * 0.08);
      for (const mat of this.beaconBeamMats) {
        mat.opacity = beamOpacity;
      }
    }

    for (const ring of this.pulseRings) {
      if (lightAge < 0) {
        ring.mesh.visible = false;
        ring.material.opacity = 0;
        continue;
      }
      ring.mesh.visible = true;
      const cycle = (lightAge / 1.85 + ring.phaseOffset) % 1;
      ring.mesh.scale.setScalar(0.6 + cycle * 3.1);
      ring.material.opacity = (1 - cycle) * (1 - cycle) * 0.78;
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
        const status = sync
          ? gl.getSyncParameter(sync, gl.SYNC_STATUS)
          : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          this.timerId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.timerId = window.setTimeout(cb, 55);
        }
      };
      this.timerId = window.setTimeout(poll, 5);
    } else {
      this.timerId = window.setTimeout(cb, 65);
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
    if (document.hidden) {
      this.lastTickMs = performance.now();
      this.scheduleNextTick();
      return;
    }
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0, (now - this.lastTickMs) / 1000));
    this.lastTickMs = now;
    this.elapsedSec += dt;

    this.applyAnimationFrame(this.elapsedSec, dt);
    this.renderer.render(this.scene, this.camera);
    this.scheduleNextTick();
  };

  public pause(): void {
    this.stopLoop();
  }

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
    this.factory.dispose();
    this.materials.dispose();
    this.envTexture.dispose();
    this.renderer.dispose();
  }
}
