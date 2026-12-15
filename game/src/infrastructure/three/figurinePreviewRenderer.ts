import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {
  EntityType,
  FactionId,
  type ActiveToolType,
} from '@/domain/game/types';
import {
  createMaterialLibrary,
  type TabletopMaterialLibrary,
} from '@/infrastructure/three/materials';
import {
  FigurineFactory,
  type FigurineHandle,
} from '@/infrastructure/three/figurineFactory';

export type AmmoPreviewId = 'AMMO_STONE' | 'AMMO_ARROWS' | 'AMMO_FIRE';
export type PreviewToolId =
  | Exclude<ActiveToolType, null>
  | AmmoPreviewId
  | 'BRAND_LOGO';

export function isAmmoPreviewId(tool: PreviewToolId): tool is AmmoPreviewId {
  return (
    tool === 'AMMO_STONE' || tool === 'AMMO_ARROWS' || tool === 'AMMO_FIRE'
  );
}

interface PreviewSlot {
  id: string;
  canvas: HTMLCanvasElement;
  ctx2d: CanvasRenderingContext2D | null;
  tool: PreviewToolId;
  faction: FactionId;
  stage: THREE.Group;
  handle: FigurineHandle | null;
  extraSpinObj?: THREE.Object3D;
  angle: number;
  turntable: boolean;
}

export interface RegisterSlotOptions {
  turntable?: boolean;
  initialAngle?: number;
}

const RENDER_SIZE = 224;
const TURNTABLE_SPEED_RAD_PER_SEC = 0.36;
const PREVIEW_MIN_INTERVAL_MS = 33;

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

/**
 * Shared single-context Three.js turntable renderer for rotating 3D dock figurines.
 * Renders all active dock preview slots through one lightweight offscreen WebGL context
 * and blits them onto 2D canvases so the browser never runs out of WebGL contexts.
 */
class FigurinePreviewRenderer {
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private materials: TabletopMaterialLibrary | null = null;
  private factory: FigurineFactory | null = null;
  private readonly geoCache = new Map<string, THREE.BufferGeometry>();
  private readonly extraMats: THREE.Material[] = [];
  private ammoStoneMat: THREE.MeshStandardMaterial | null = null;
  private ammoFireCoreMat: THREE.MeshStandardMaterial | null = null;
  private ammoFireOuterMat: THREE.MeshStandardMaterial | null = null;
  private ammoFireTipMat: THREE.MeshStandardMaterial | null = null;
  private demolishAccentMat: THREE.MeshStandardMaterial | null = null;
  private brandLogoRimMat: THREE.MeshStandardMaterial | null = null;

  private readonly slots = new Map<string, PreviewSlot>();
  private isSoftwareGl = false;
  private loopTimer = 0;
  private rafId = 0;
  private lastTickMs = 0;
  private running = false;

  private ensureInitialized(): boolean {
    if (this.renderer && this.scene && this.camera && this.factory) {
      return true;
    }

    try {
      this.isSoftwareGl = detectSoftwareWebGL();
      const renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: !this.isSoftwareGl,
        powerPreference: 'default',
      });
      renderer.setClearColor(0x000000, 0);
      renderer.setPixelRatio(1);
      renderer.setSize(RENDER_SIZE, RENDER_SIZE, false);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.shadowMap.enabled = !this.isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
      roomEnv.dispose();
      pmrem.dispose();

      // Studio 3-point lighting with stronger key-to-fill contrast for crisp form definition
      const keyLight = new THREE.DirectionalLight('#fff8eb', 2.25);
      keyLight.position.set(2.8, 4.8, 3.2);
      keyLight.castShadow = !this.isSoftwareGl;
      keyLight.shadow.mapSize.width = 512;
      keyLight.shadow.mapSize.height = 512;
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 14;
      keyLight.shadow.camera.left = -2;
      keyLight.shadow.camera.right = 2;
      keyLight.shadow.camera.top = 2;
      keyLight.shadow.camera.bottom = -2;
      keyLight.shadow.bias = -0.001;
      scene.add(keyLight);

      const hemiLight = new THREE.HemisphereLight('#cbd5e1', '#1e293b', 0.68);
      scene.add(hemiLight);

      const rimLight = new THREE.DirectionalLight('#93c5fd', 0.85);
      rimLight.position.set(-3.2, 2.8, -2.6);
      scene.add(rimLight);

      // Subtle shadow-catching ground disc for grounding depth
      const shadowPlane = new THREE.Mesh(
        this.cachedGeo('shadow_disc', () => new THREE.CircleGeometry(0.92, 28)),
        this.trackMat(
          new THREE.ShadowMaterial({
            opacity: 0.4,
          }),
        ),
      );
      shadowPlane.rotation.x = -Math.PI / 2;
      shadowPlane.position.y = -0.64;
      shadowPlane.receiveShadow = true;
      scene.add(shadowPlane);

      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 20);
      camera.position.set(0, 1.0, 3.05);
      camera.lookAt(0, -0.02, 0);

      const materials = createMaterialLibrary(
        renderer.capabilities.getMaxAnisotropy(),
      );
      const factory = new FigurineFactory(materials);

      this.renderer = renderer;
      this.scene = scene;
      this.camera = camera;
      this.materials = materials;
      this.factory = factory;
      return true;
    } catch {
      return false;
    }
  }

  private cachedGeo<T extends THREE.BufferGeometry>(
    key: string,
    factory: () => T,
  ): T {
    const existing = this.geoCache.get(key);
    if (existing) return existing as T;
    const created = factory();
    this.geoCache.set(key, created);
    return created;
  }

  private trackMat<T extends THREE.Material>(m: T): T {
    this.extraMats.push(m);
    return m;
  }

  private createExtraToolModel(
    tool: 'FLARE' | 'REGENERATOR' | 'DEMOLISH' | AmmoPreviewId,
  ): {group: THREE.Group; spinObj?: THREE.Object3D} {
    const mats = this.materials!;
    const group = new THREE.Group();

    if (tool === 'AMMO_STONE') {
      // Iron-bound heavy siege boulder resting on stone chips
      if (!this.ammoStoneMat) {
        this.ammoStoneMat = this.trackMat(
          new THREE.MeshStandardMaterial({
            color: '#a8a29e',
            roughness: 0.9,
            metalness: 0.05,
            flatShading: true,
          }),
        );
      }

      const boulder = new THREE.Mesh(
        this.cachedGeo('ammo_stone_boulder', () => new THREE.DodecahedronGeometry(0.42, 0)),
        this.ammoStoneMat,
      );
      boulder.position.y = 0.44;
      boulder.rotation.set(0.32, 0.48, 0.16);
      group.add(boulder);

      // Two crossed wrought-iron siege bands wrapping the stone
      const bandGeo = this.cachedGeo('ammo_stone_band', () => new THREE.TorusGeometry(0.425, 0.032, 8, 24));
      const bandA = new THREE.Mesh(bandGeo, mats.steelDark);
      bandA.position.y = 0.44;
      bandA.rotation.x = Math.PI / 2 - 0.14;
      group.add(bandA);

      const bandB = new THREE.Mesh(bandGeo, mats.steelDark);
      bandB.position.y = 0.44;
      bandB.rotation.y = Math.PI / 4;
      group.add(bandB);

      // Brass rivets on the strap junctions
      const rivetGeo = this.cachedGeo('ammo_stone_rivet', () => new THREE.SphereGeometry(0.048, 8, 6));
      const rivetPositions: Array<[number, number, number]> = [
        [0.31, 0.44, 0.31],
        [-0.31, 0.44, -0.31],
        [0, 0.86, 0],
      ];
      for (const [rx, ry, rz] of rivetPositions) {
        const rivet = new THREE.Mesh(rivetGeo, mats.brassBurnished);
        rivet.position.set(rx, ry, rz);
        group.add(rivet);
      }

      // Grounding stone chips at base
      const chipA = new THREE.Mesh(
        this.cachedGeo('ammo_stone_chip_a', () => new THREE.DodecahedronGeometry(0.11, 0)),
        mats.stoneDark,
      );
      chipA.position.set(-0.34, 0.09, 0.24);
      group.add(chipA);

      const chipB = new THREE.Mesh(
        this.cachedGeo('ammo_stone_chip_b', () => new THREE.DodecahedronGeometry(0.085, 0)),
        mats.stoneLight,
      );
      chipB.position.set(0.32, 0.07, -0.22);
      group.add(chipB);

      return {group};
    }

    if (tool === 'AMMO_ARROWS') {
      // Dynamic fanned war-arrow volley sheaf bound by a brass-trimmed collar
      const shaftGeo = this.cachedGeo(
        'ammo_arrow_shaft',
        () => new THREE.CylinderGeometry(0.024, 0.028, 0.94, 7),
      );
      const headGeo = this.cachedGeo('ammo_arrow_head', () => new THREE.ConeGeometry(0.062, 0.19, 4));
      const featherGeo = this.cachedGeo('ammo_arrow_feather', () => new THREE.BoxGeometry(0.12, 0.2, 0.014));

      const arrowSpecs: Array<{
        x: number;
        z: number;
        rotX: number;
        rotZ: number;
        yOff: number;
      }> = [
        {x: 0, z: 0, rotX: 0, rotZ: 0, yOff: 0.06},
        {x: 0.08, z: 0.05, rotX: 0.14, rotZ: -0.22, yOff: 0.02},
        {x: -0.08, z: 0.05, rotX: 0.14, rotZ: 0.22, yOff: 0.02},
        {x: 0.06, z: -0.08, rotX: -0.18, rotZ: -0.16, yOff: 0.0},
        {x: -0.06, z: -0.08, rotX: -0.18, rotZ: 0.16, yOff: 0.0},
      ];

      const sheaf = new THREE.Group();
      sheaf.position.y = 0.56;
      sheaf.rotation.z = -0.18;

      for (let i = 0; i < arrowSpecs.length; i++) {
        const spec = arrowSpecs[i];
        const arrow = new THREE.Group();
        arrow.position.set(spec.x, spec.yOff, spec.z);
        arrow.rotation.set(spec.rotX, 0, spec.rotZ);

        const shaft = new THREE.Mesh(shaftGeo, mats.woodWarm);
        arrow.add(shaft);

        const head = new THREE.Mesh(headGeo, mats.steelBright);
        head.position.y = 0.54;
        arrow.add(head);

        const vaneMat = i === 0 ? mats.roofTerracotta : mats.ivoryPawn;
        const vaneA = new THREE.Mesh(featherGeo, vaneMat);
        vaneA.position.y = -0.36;
        arrow.add(vaneA);

        const vaneB = new THREE.Mesh(featherGeo, vaneMat);
        vaneB.position.y = -0.36;
        vaneB.rotation.y = Math.PI / 2;
        arrow.add(vaneB);

        sheaf.add(arrow);
      }

      // Leather binding sleeve + brass tension ring
      const collar = new THREE.Mesh(
        this.cachedGeo('ammo_arrow_collar', () => new THREE.CylinderGeometry(0.18, 0.19, 0.16, 12)),
        mats.woodDark,
      );
      collar.position.y = -0.04;
      sheaf.add(collar);

      const brassRing = new THREE.Mesh(
        this.cachedGeo('ammo_arrow_ring', () => new THREE.TorusGeometry(0.19, 0.028, 8, 20)),
        mats.brassBurnished,
      );
      brassRing.rotation.x = Math.PI / 2;
      brassRing.position.y = -0.04;
      sheaf.add(brassRing);

      group.add(sheaf);
      return {group};
    }

    if (tool === 'AMMO_FIRE') {
      // Incendiary iron-caged firebomb with blazing multi-layer flames & orbiting sparks
      if (!this.ammoFireCoreMat) {
        this.ammoFireCoreMat = this.trackMat(
          new THREE.MeshStandardMaterial({
            color: '#fef08a',
            emissive: '#f59e0b',
            emissiveIntensity: 1.45,
            roughness: 0.25,
            metalness: 0.0,
          }),
        );
      }
      if (!this.ammoFireOuterMat) {
        this.ammoFireOuterMat = this.trackMat(
          new THREE.MeshStandardMaterial({
            color: '#fb923c',
            emissive: '#ea580c',
            emissiveIntensity: 1.15,
            roughness: 0.35,
            metalness: 0.0,
          }),
        );
      }
      if (!this.ammoFireTipMat) {
        this.ammoFireTipMat = this.trackMat(
          new THREE.MeshStandardMaterial({
            color: '#ef4444',
            emissive: '#dc2626',
            emissiveIntensity: 0.9,
            roughness: 0.4,
            metalness: 0.0,
          }),
        );
      }

      // Grounded iron crucible base
      const cradle = new THREE.Mesh(
        this.cachedGeo('ammo_fire_cradle', () => new THREE.CylinderGeometry(0.24, 0.3, 0.12, 12)),
        mats.steelDark,
      );
      cradle.position.y = 0.06;
      group.add(cradle);

      // Glowing molten incendiary sphere
      const core = new THREE.Mesh(
        this.cachedGeo('ammo_fire_core', () => new THREE.SphereGeometry(0.31, 16, 12)),
        this.ammoFireOuterMat,
      );
      core.position.y = 0.38;
      group.add(core);

      // Forged iron cage ribs around the burning sphere
      const ribGeo = this.cachedGeo('ammo_fire_rib', () => new THREE.TorusGeometry(0.33, 0.026, 8, 22));
      const ribA = new THREE.Mesh(ribGeo, mats.steelDark);
      ribA.position.y = 0.38;
      group.add(ribA);

      const ribB = new THREE.Mesh(ribGeo, mats.steelDark);
      ribB.position.y = 0.38;
      ribB.rotation.y = Math.PI / 2;
      group.add(ribB);

      const ribC = new THREE.Mesh(ribGeo, mats.brassBurnished);
      ribC.position.y = 0.38;
      ribC.rotation.x = Math.PI / 2;
      group.add(ribC);

      // Layered 3D flame crown
      const flameCrown = new THREE.Group();
      flameCrown.position.y = 0.6;

      const mainFlame = new THREE.Mesh(
        this.cachedGeo('ammo_fire_main', () => new THREE.ConeGeometry(0.18, 0.56, 6)),
        this.ammoFireCoreMat,
      );
      mainFlame.position.y = 0.24;
      flameCrown.add(mainFlame);

      const sideFlames: Array<{
        x: number;
        z: number;
        rotX: number;
        rotZ: number;
        scale: number;
        mat: THREE.Material;
      }> = [
        {x: 0.14, z: 0.08, rotX: 0.18, rotZ: -0.28, scale: 0.85, mat: this.ammoFireOuterMat},
        {x: -0.15, z: 0.06, rotX: 0.14, rotZ: 0.3, scale: 0.82, mat: this.ammoFireOuterMat},
        {x: 0.04, z: -0.15, rotX: -0.26, rotZ: -0.1, scale: 0.78, mat: this.ammoFireTipMat},
        {x: -0.06, z: 0.14, rotX: 0.24, rotZ: 0.14, scale: 0.74, mat: this.ammoFireTipMat},
      ];
      const tongueGeo = this.cachedGeo('ammo_fire_tongue', () => new THREE.ConeGeometry(0.13, 0.42, 5));
      for (const sf of sideFlames) {
        const tongue = new THREE.Mesh(tongueGeo, sf.mat);
        tongue.position.set(sf.x, 0.16, sf.z);
        tongue.rotation.set(sf.rotX, 0, sf.rotZ);
        tongue.scale.setScalar(sf.scale);
        flameCrown.add(tongue);
      }

      // Orbiting sparks
      const sparkGeo = this.cachedGeo('ammo_fire_spark', () => new THREE.OctahedronGeometry(0.045, 0));
      const sparkPositions: Array<[number, number, number]> = [
        [0.34, 0.28, 0.12],
        [-0.32, 0.42, -0.14],
        [0.1, 0.58, -0.26],
      ];
      for (const [sx, sy, sz] of sparkPositions) {
        const spark = new THREE.Mesh(sparkGeo, this.ammoFireCoreMat);
        spark.position.set(sx, sy, sz);
        flameCrown.add(spark);
      }

      group.add(flameCrown);
      return {group, spinObj: flameCrown};
    }

    if (tool === 'FLARE' || tool === 'REGENERATOR') {
      const isRegen = tool === 'REGENERATOR';
      // Illuminated floating lantern with radiant halo ring (violet for Flare, emerald green for Regenerator)
      const base = new THREE.Mesh(
        this.cachedGeo('lantern_base', () => new THREE.CylinderGeometry(0.32, 0.38, 0.1, 16)),
        mats.stoneDark,
      );
      base.position.y = 0.05;
      group.add(base);

      const stand = new THREE.Mesh(
        this.cachedGeo('lantern_stand', () => new THREE.CylinderGeometry(0.08, 0.15, 0.16, 8)),
        isRegen ? mats.regeneratorRingMat : mats.brassBurnished,
      );
      stand.position.y = 0.15;
      group.add(stand);

      // Tapered light cone strictly underneath the floating orb (y = 0.10 .. 0.66)
      const beam = new THREE.Mesh(
        this.cachedGeo('lantern_beam', () => new THREE.CylinderGeometry(0.08, 0.34, 0.56, 14, 1, true)),
        isRegen ? mats.regeneratorBeam : mats.flareBeam,
      );
      beam.position.y = 0.38;
      group.add(beam);

      const halo = new THREE.Mesh(
        this.cachedGeo('lantern_halo', () => new THREE.TorusGeometry(0.32, 0.034, 8, 24)),
        isRegen ? mats.regeneratorRingMat : mats.flareRingMat,
      );
      halo.position.y = 0.92;
      halo.rotation.x = Math.PI / 3;
      group.add(halo);

      const orb = new THREE.Mesh(
        this.cachedGeo('lantern_orb', () => new THREE.OctahedronGeometry(0.21, 0)),
        isRegen ? mats.regeneratorOrbMat : mats.flareOrbMat,
      );
      orb.position.y = 0.92;
      group.add(orb);

      return {group, spinObj: orb};
    }

    if (tool === 'DEMOLISH') {
      // Sculpted demolition warhammer resting against a stone masonry block + gold refund coin
      const stoneBlock = new THREE.Mesh(
        this.cachedGeo('demolish_block', () => new THREE.BoxGeometry(0.46, 0.3, 0.42)),
        mats.stoneLight,
      );
      stoneBlock.position.set(-0.08, 0.15, 0);
      group.add(stoneBlock);

      const crackedTop = new THREE.Mesh(
        this.cachedGeo('demolish_top', () => new THREE.BoxGeometry(0.22, 0.14, 0.2)),
        mats.stoneDark,
      );
      crackedTop.position.set(-0.14, 0.36, -0.06);
      crackedTop.rotation.z = 0.18;
      group.add(crackedTop);

      const hammerPivot = new THREE.Group();
      hammerPivot.position.set(0.14, 0.44, 0.04);
      hammerPivot.rotation.z = -0.42;

      const handle = new THREE.Mesh(
        this.cachedGeo('demolish_handle', () => new THREE.CylinderGeometry(0.038, 0.044, 0.78, 8)),
        mats.woodDark,
      );
      hammerPivot.add(handle);

      const head = new THREE.Mesh(
        this.cachedGeo('demolish_head', () => new THREE.BoxGeometry(0.36, 0.16, 0.16)),
        mats.steelBright,
      );
      head.position.y = 0.34;
      hammerPivot.add(head);

      if (!this.demolishAccentMat) {
        this.demolishAccentMat = this.trackMat(
          new THREE.MeshStandardMaterial({
            color: '#e11d48',
            roughness: 0.45,
            metalness: 0.25,
          }),
        );
      }
      const accentBand = new THREE.Mesh(
        this.cachedGeo('demolish_band', () => new THREE.BoxGeometry(0.12, 0.18, 0.18)),
        this.demolishAccentMat,
      );
      accentBand.position.y = 0.34;
      hammerPivot.add(accentBand);
      group.add(hammerPivot);

      const coin = new THREE.Mesh(
        this.cachedGeo('demolish_coin', () => new THREE.CylinderGeometry(0.14, 0.14, 0.045, 16)),
        mats.brassBurnished,
      );
      coin.rotation.x = Math.PI / 2;
      coin.position.set(0.24, 0.14, 0.26);
      group.add(coin);

      return {group};
    }

    return {group};
  }

  private buildNormalizedStage(
    tool: PreviewToolId,
    faction: FactionId,
  ): {
    stage: THREE.Group;
    handle: FigurineHandle | null;
    extraSpinObj?: THREE.Object3D;
  } {
    const stage = new THREE.Group();
    let modelGroup: THREE.Group | null = null;
    let handle: FigurineHandle | null = null;
    let extraSpinObj: THREE.Object3D | undefined;

    let scaleFactor = 1.26;
    let centerVertically = false;

    if (tool === 'BRAND_LOGO') {
      const mats = this.materials!;
      const tiltGroup = new THREE.Group();
      const innerGroup = new THREE.Group();

      const rimGeo = this.cachedGeo('brand_logo_rim', () => {
        const g = new THREE.CylinderGeometry(0.95, 0.97, 0.045, 6);
        g.translate(0, 0.022, 0);
        return g;
      });
      if (!this.brandLogoRimMat) {
        this.brandLogoRimMat = this.trackMat(
          new THREE.MeshStandardMaterial({
            color: '#1b2b20',
            roughness: 0.95,
            metalness: 0.04,
          }),
        );
      }
      innerGroup.add(new THREE.Mesh(rimGeo, this.brandLogoRimMat));

      const hexGeo = this.cachedGeo('brand_logo_hex', () => {
        const g = new THREE.CylinderGeometry(0.92, 0.94, 0.26, 6);
        g.translate(0, 0.13, 0);
        return g;
      });
      const hexMesh = new THREE.Mesh(hexGeo, [
        mats.tileSideByFaction[faction],
        mats.tileTopByFaction[faction],
        mats.tileSideByFaction[faction],
      ]);
      innerGroup.add(hexMesh);

      handle = this.factory!.createFigurine(EntityType.FARM, faction, 17);
      if (handle) {
        handle.group.position.set(0, 0.26, 0);
        innerGroup.add(handle.group);
      }

      innerGroup.rotation.y = 0.24;
      tiltGroup.add(innerGroup);
      tiltGroup.rotation.x = 0.24;

      modelGroup = tiltGroup;
      scaleFactor = 1.5;
      centerVertically = true;
    } else if (
      tool === 'FLARE' ||
      tool === 'REGENERATOR' ||
      tool === 'DEMOLISH' ||
      isAmmoPreviewId(tool)
    ) {
      const built = this.createExtraToolModel(tool);
      modelGroup = built.group;
      extraSpinObj = built.spinObj;
    } else {
      handle = this.factory!.createFigurine(tool as EntityType, faction, 17);
      modelGroup = handle?.group ?? null;
    }

    if (modelGroup) {
      const box = new THREE.Box3().setFromObject(modelGroup);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      const maxDim = Math.max(0.4, size.x, size.y, size.z);
      const scale = scaleFactor / maxDim;
      modelGroup.scale.setScalar(scale);
      modelGroup.position.set(
        -center.x * scale,
        centerVertically
          ? -center.y * scale - 0.02
          : -box.min.y * scale - 0.64,
        -center.z * scale,
      );
      modelGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
      stage.add(modelGroup);
    }

    return {stage, handle, extraSpinObj};
  }

  public registerSlot(
    id: string,
    canvas: HTMLCanvasElement,
    tool: PreviewToolId,
    faction: FactionId,
    options?: RegisterSlotOptions,
  ): boolean {
    if (!this.ensureInitialized()) return false;

    const built = this.buildNormalizedStage(tool, faction);
    const slot: PreviewSlot = {
      id,
      canvas,
      ctx2d: canvas.getContext('2d'),
      tool,
      faction,
      stage: built.stage,
      handle: built.handle,
      extraSpinObj: built.extraSpinObj,
      angle: options?.initialAngle ?? 0.45,
      turntable: options?.turntable ?? true,
    };
    this.slots.set(id, slot);
    this.renderSingleSlot(slot);
    this.ensureLoopRunning();
    return true;
  }

  public updateSlot(
    id: string,
    tool: PreviewToolId,
    faction: FactionId,
  ): void {
    const slot = this.slots.get(id);
    if (!slot || !this.ensureInitialized()) return;
    if (slot.tool === tool && slot.faction === faction) return;

    const built = this.buildNormalizedStage(tool, faction);
    slot.tool = tool;
    slot.faction = faction;
    slot.stage = built.stage;
    slot.handle = built.handle;
    slot.extraSpinObj = built.extraSpinObj;
    this.renderSingleSlot(slot);
  }

  public unregisterSlot(id: string): void {
    this.slots.delete(id);
    if (this.slots.size === 0) {
      this.stopLoop();
    }
  }

  private renderSingleSlot(slot: PreviewSlot): void {
    if (!this.renderer || !this.scene || !this.camera || !slot.ctx2d) return;

    slot.stage.rotation.y = slot.angle;
    this.scene.add(slot.stage);
    this.renderer.render(this.scene, this.camera);
    this.scene.remove(slot.stage);

    const w = slot.canvas.width;
    const h = slot.canvas.height;
    slot.ctx2d.imageSmoothingEnabled = true;
    slot.ctx2d.imageSmoothingQuality = 'high';
    slot.ctx2d.clearRect(0, 0, w, h);
    slot.ctx2d.drawImage(this.renderer.domElement, 0, 0, w, h);
  }

  private hasAnimatedSlots(): boolean {
    for (const slot of this.slots.values()) {
      if (
        slot.turntable ||
        slot.handle?.windmillRotor ||
        slot.handle?.lanternCore ||
        slot.extraSpinObj
      ) {
        return true;
      }
    }
    return false;
  }

  private ensureLoopRunning(): void {
    if (this.running || !this.hasAnimatedSlots()) return;
    this.running = true;
    this.lastTickMs = performance.now();

    const step = () => {
      if (!this.running || this.slots.size === 0 || !this.hasAnimatedSlots()) {
        this.running = false;
        return;
      }
      if (document.hidden) {
        this.lastTickMs = performance.now();
        this.rafId = requestAnimationFrame(step);
        return;
      }
      const now = performance.now();
      const elapsedMs = now - this.lastTickMs;
      if (!this.isSoftwareGl && elapsedMs < PREVIEW_MIN_INTERVAL_MS) {
        this.rafId = requestAnimationFrame(step);
        return;
      }
      const dt = Math.min(0.12, elapsedMs / 1000);
      this.lastTickMs = now;

      for (const slot of this.slots.values()) {
        let dirty = false;
        if (slot.turntable) {
          slot.angle += dt * TURNTABLE_SPEED_RAD_PER_SEC;
          dirty = true;
        }
        if (slot.handle?.windmillRotor) {
          slot.handle.windmillRotor.rotation.z -= dt * 1.1;
          dirty = true;
        }
        if (slot.handle?.lanternCore) {
          slot.handle.lanternCore.rotation.y += dt * 0.9;
          dirty = true;
        }
        if (slot.extraSpinObj) {
          slot.extraSpinObj.rotation.y += dt * 1.0;
          dirty = true;
        }
        if (dirty && slot.canvas.width > 0 && slot.canvas.height > 0) {
          this.renderSingleSlot(slot);
        }
      }

      if (this.isSoftwareGl) {
        this.loopTimer = window.setTimeout(step, 95);
      } else {
        this.rafId = requestAnimationFrame(step);
      }
    };

    if (this.isSoftwareGl) {
      this.loopTimer = window.setTimeout(step, 95);
    } else {
      this.rafId = requestAnimationFrame(step);
    }
  }

  private stopLoop(): void {
    this.running = false;
    cancelAnimationFrame(this.rafId);
    window.clearTimeout(this.loopTimer);
  }
}

export const figurinePreviewRenderer = new FigurinePreviewRenderer();
