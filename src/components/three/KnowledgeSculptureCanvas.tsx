"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { Pause, Play } from "lucide-react";

interface KnowledgeSculptureCanvasProps {
  className?: string;
}

interface BookSpec {
  name: string;
  width: number;
  height: number;
  depth: number;
  coverColor: number;
  withRibbon?: boolean;
  position: [number, number, number];
  rotation: [number, number, number];
}

function createFlashcardTexture(accentHex: string, dark: boolean): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = dark ? "#232a33" : "#fcfaf5";
    ctx.fillRect(0, 0, 256, 160);

    // Top accent rule
    ctx.fillStyle = accentHex;
    ctx.fillRect(20, 22, 48, 6);

    // Subtle ruled lines resembling a study flashcard
    ctx.fillStyle = dark ? "rgba(243, 241, 235, 0.16)" : "rgba(20, 23, 26, 0.12)";
    ctx.fillRect(20, 48, 184, 5);
    ctx.fillRect(20, 66, 212, 5);
    ctx.fillRect(20, 84, 156, 5);
    ctx.fillRect(20, 114, 118, 4);
    ctx.fillRect(20, 130, 86, 4);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function KnowledgeSculptureCanvas({ className = "" }: KnowledgeSculptureCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef<boolean>(false);
  const spinVelocityRef = useRef<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [webglError, setWebglError] = useState<boolean>(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      pausedRef.current = true;
      setIsPaused(true);
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    const width = container.clientWidth || 540;
    const height = container.clientHeight || 440;
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 0.15, 6.2);

    // Procedural studio environment for realistic brushed brass & frosted glass reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // Warm studio three-point lighting with subtle Neon mint-teal rim
    const hemiLight = new THREE.HemisphereLight(0xf2faf7, 0x111315, 1.15);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.9);
    keyLight.position.set(4.5, 5.5, 5);
    const fillLight = new THREE.DirectionalLight(0xcae6dc, 0.95);
    fillLight.position.set(-4, 2, 3);
    const rimLight = new THREE.DirectionalLight(0x285d49, 1.25);
    rimLight.position.set(-3.5, -3, -4);
    scene.add(hemiLight, keyLight, fillLight, rimLight);

    const root = new THREE.Group();
    scene.add(root);

    const booksGroup = new THREE.Group();
    booksGroup.name = "BooksGroup";
    root.add(booksGroup);

    const cardsGroup = new THREE.Group();
    cardsGroup.name = "CardsGroup";
    root.add(cardsGroup);

    const isDarkMode = () => document.documentElement.classList.contains("dark");

    // Shared disposal pools
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };

    // Shared crafted materials: Brushed Mint-Silver, Archival Paper, Neon Teal, Frosted Glass
    const brassMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xcae6dc,
        metalness: 0.78,
        roughness: 0.24,
      }),
    );

    const paperMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe6ece9,
        roughness: 0.85,
        metalness: 0.02,
      }),
    );

    const ribbonMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xcae6dc,
        roughness: 0.4,
        metalness: 0.15,
      }),
    );

    const frostedGlassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: isDarkMode() ? 0xcae6dc : 0xeaf4f0,
        transmission: 0.62,
        opacity: 1,
        transparent: true,
        roughness: 0.16,
        metalness: 0.0,
        ior: 1.45,
        thickness: 0.28,
        reflectivity: 0.45,
      }),
    );

    const cobaltCoverMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: isDarkMode() ? 0x181b1e : 0x111315,
        roughness: 0.45,
        metalness: 0.12,
        sheen: 0.35,
        sheenRoughness: 0.55,
      }),
    );

    const ceramicCoverMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: isDarkMode() ? 0x285d49 : 0x285d49,
        roughness: 0.42,
        metalness: 0.08,
        clearcoat: 0.15,
      }),
    );

    const vermilionCoverMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: isDarkMode() ? 0x26292e : 0xdbe6e1,
        roughness: 0.48,
        metalness: 0.1,
        sheen: 0.25,
      }),
    );

    function buildHardcoverBook(spec: BookSpec, coverMat: THREE.Material): THREE.Group {
      const group = new THREE.Group();
      group.name = spec.name;
      const { width: w, height: h, depth: d } = spec;
      const boardT = 0.032;

      // Front & back hardcover boards
      const boardGeo = trackGeo(new THREE.BoxGeometry(w, h, boardT));
      const frontCover = new THREE.Mesh(boardGeo, coverMat);
      frontCover.position.z = d / 2 - boardT / 2;
      const backCover = new THREE.Mesh(boardGeo, coverMat);
      backCover.position.z = -d / 2 + boardT / 2;

      // Spine
      const spineGeo = trackGeo(new THREE.BoxGeometry(boardT * 1.4, h, d));
      const spine = new THREE.Mesh(spineGeo, coverMat);
      spine.position.x = -w / 2 + boardT * 0.7;

      // Recessed archival paper block
      const pagesGeo = trackGeo(new THREE.BoxGeometry(w - 0.09, h - 0.09, d - boardT * 2.1));
      const pages = new THREE.Mesh(pagesGeo, paperMat);
      pages.position.x = 0.025;

      // Two brushed brass spine bands
      const bandGeo = trackGeo(new THREE.BoxGeometry(boardT * 1.65, 0.035, d + 0.012));
      const bandTop = new THREE.Mesh(bandGeo, brassMat);
      bandTop.position.set(-w / 2 + boardT * 0.7, h * 0.28, 0);
      const bandBottom = new THREE.Mesh(bandGeo, brassMat);
      bandBottom.position.set(-w / 2 + boardT * 0.7, -h * 0.28, 0);

      // Subtle brass cover emblem bar
      const emblemGeo = trackGeo(new THREE.BoxGeometry(w * 0.38, 0.028, 0.008));
      const emblem = new THREE.Mesh(emblemGeo, brassMat);
      emblem.position.set(0.04, h * 0.22, d / 2 + 0.004);

      group.add(frontCover, backCover, spine, pages, bandTop, bandBottom, emblem);

      // Optional Signal Vermilion bookmark ribbon
      if (spec.withRibbon) {
        const ribbonGeo = trackGeo(new THREE.BoxGeometry(0.085, 0.38, 0.014));
        const ribbon = new THREE.Mesh(ribbonGeo, ribbonMat);
        ribbon.position.set(w * 0.14, -h / 2 - 0.12, 0);
        ribbon.rotation.z = 0.08;
        group.add(ribbon);
      }

      group.position.set(...spec.position);
      group.rotation.set(...spec.rotation);
      return group;
    }

    // 3 stylized hardcover academic volumes in layered suspension
    const heroBook = buildHardcoverBook(
      {
        name: "HeroBook",
        width: 1.38,
        height: 1.84,
        depth: 0.3,
        coverColor: 0x1b4378,
        withRibbon: true,
        position: [0.0, 0.05, 0.15],
        rotation: [-0.18, -0.42, 0.14],
      },
      cobaltCoverMat,
    );

    const ceramicBook = buildHardcoverBook(
      {
        name: "CeramicBook",
        width: 1.02,
        height: 1.36,
        depth: 0.22,
        coverColor: 0xebe5d8,
        position: [-1.42, 0.62, -0.55],
        rotation: [0.22, 0.48, -0.24],
      },
      ceramicCoverMat,
    );

    const vermilionBook = buildHardcoverBook(
      {
        name: "VermilionBook",
        width: 0.96,
        height: 1.24,
        depth: 0.2,
        coverColor: 0xc2410c,
        position: [1.35, -0.68, -0.45],
        rotation: [-0.26, -0.58, -0.18],
      },
      vermilionCoverMat,
    );

    booksGroup.add(heroBook, ceramicBook, vermilionBook);

    // 4 floating flashcards: 2 frosted glass slabs + 2 ruled cardstock flashcards
    const darkNow = isDarkMode();
    const cardTexCobalt = createFlashcardTexture(darkNow ? "#cae6dc" : "#285d49", darkNow);
    const cardTexSignal = createFlashcardTexture("#285d49", darkNow);
    textures.push(cardTexCobalt, cardTexSignal);

    const cardMatCobalt = trackMat(
      new THREE.MeshStandardMaterial({
        map: cardTexCobalt,
        roughness: 0.65,
        metalness: 0.02,
      }),
    );
    const cardMatSignal = trackMat(
      new THREE.MeshStandardMaterial({
        map: cardTexSignal,
        roughness: 0.65,
        metalness: 0.02,
      }),
    );

    const cardGeo = trackGeo(new THREE.BoxGeometry(0.92, 0.58, 0.024));
    const glassCardGeo = trackGeo(new THREE.BoxGeometry(0.86, 0.54, 0.036));

    const flashcard1 = new THREE.Mesh(cardGeo, cardMatCobalt);
    flashcard1.name = "Card1";
    flashcard1.position.set(1.48, 0.74, 0.45);
    flashcard1.rotation.set(0.14, -0.52, -0.12);

    const flashcard2 = new THREE.Mesh(glassCardGeo, frostedGlassMat);
    flashcard2.name = "Card2";
    flashcard2.position.set(-1.32, -0.78, 0.52);
    flashcard2.rotation.set(-0.18, 0.44, 0.16);

    const flashcard3 = new THREE.Mesh(cardGeo, cardMatSignal);
    flashcard3.name = "Card3";
    flashcard3.position.set(-0.32, 1.38, -0.25);
    flashcard3.rotation.set(0.32, 0.18, -0.09);

    const flashcard4 = new THREE.Mesh(glassCardGeo, frostedGlassMat);
    flashcard4.name = "Card4";
    flashcard4.position.set(0.55, -1.25, 0.25);
    flashcard4.rotation.set(-0.22, -0.28, 0.11);

    cardsGroup.add(flashcard1, flashcard2, flashcard3, flashcard4);

    // Delicate brushed-brass orbital arc framing the composition
    const brassRingGeo = trackGeo(new THREE.TorusGeometry(2.05, 0.014, 16, 110));
    const brassRing = new THREE.Mesh(brassRingGeo, brassMat);
    brassRing.name = "BrassArc";
    brassRing.rotation.set(Math.PI / 2.6, -Math.PI / 7, 0.15);
    root.add(brassRing);

    // Small brushed-brass orbital counterweights
    const beadGeo = trackGeo(new THREE.OctahedronGeometry(0.075, 0));
    const bead1 = new THREE.Mesh(beadGeo, brassMat);
    bead1.position.set(2.02, 0.25, 0.1);
    const bead2 = new THREE.Mesh(beadGeo, ribbonMat);
    bead2.position.set(-1.95, -0.18, 0.3);
    cardsGroup.add(bead1, bead2);

    // Keyframed AnimationClip + AnimationMixer (threejs-animation SKILL.md)
    const heroBob = new THREE.NumberKeyframeTrack(
      "BooksGroup/HeroBook.position[y]",
      [0, 3.5, 7, 10.5, 14],
      [0.05, 0.2, 0.05, -0.1, 0.05],
    );
    heroBob.setInterpolation(THREE.InterpolateSmooth);

    const ceramicBob = new THREE.NumberKeyframeTrack(
      "BooksGroup/CeramicBook.position[y]",
      [0, 3.5, 7, 10.5, 14],
      [0.62, 0.48, 0.62, 0.76, 0.62],
    );
    ceramicBob.setInterpolation(THREE.InterpolateSmooth);

    const vermilionBob = new THREE.NumberKeyframeTrack(
      "BooksGroup/VermilionBook.position[y]",
      [0, 3.5, 7, 10.5, 14],
      [-0.68, -0.54, -0.68, -0.82, -0.68],
    );
    vermilionBob.setInterpolation(THREE.InterpolateSmooth);

    const card1Bob = new THREE.NumberKeyframeTrack(
      "CardsGroup/Card1.position[y]",
      [0, 3.5, 7, 10.5, 14],
      [0.74, 0.9, 0.74, 0.58, 0.74],
    );
    card1Bob.setInterpolation(THREE.InterpolateSmooth);

    const card2Bob = new THREE.NumberKeyframeTrack(
      "CardsGroup/Card2.position[y]",
      [0, 3.5, 7, 10.5, 14],
      [-0.78, -0.92, -0.78, -0.64, -0.78],
    );
    card2Bob.setInterpolation(THREE.InterpolateSmooth);

    const clip = new THREE.AnimationClip("DynaFloatingBooks", 14, [
      heroBob,
      ceramicBob,
      vermilionBob,
      card1Bob,
      card2Bob,
    ]);

    const mixer = new THREE.AnimationMixer(root);
    mixer.clipAction(clip).play();

    // Theme observer for Light / Dark adaptation
    const syncThemeColors = () => {
      const dark = isDarkMode();
      cobaltCoverMat.color.setHex(dark ? 0x181b1e : 0x111315);
      vermilionCoverMat.color.setHex(dark ? 0x26292e : 0xdbe6e1);
      frostedGlassMat.color.setHex(dark ? 0xcae6dc : 0xeaf4f0);

      const nextCobaltTex = createFlashcardTexture(dark ? "#cae6dc" : "#285d49", dark);
      const nextSignalTex = createFlashcardTexture("#285d49", dark);
      textures.push(nextCobaltTex, nextSignalTex);
      cardMatCobalt.map = nextCobaltTex;
      cardMatCobalt.needsUpdate = true;
      cardMatSignal.map = nextSignalTex;
      cardMatSignal.needsUpdate = true;

      if (pausedRef.current) {
        renderer.render(scene, camera);
      }
    };

    const themeObserver = new MutationObserver(syncThemeColors);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    // Global mouse hovering anywhere on the page + velocity-reactive tilt
    let targetRotX = 0;
    let targetRotY = 0;
    let velX = 0;
    let velY = 0;
    let lastClientX: number | null = null;
    let lastClientY: number | null = null;

    const onWindowPointerMove = (e: PointerEvent) => {
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const nx = (e.clientX / vw) * 2 - 1;
      const ny = (e.clientY / vh) * 2 - 1;

      targetRotY = nx * 0.42;
      targetRotX = ny * 0.28;

      if (lastClientX !== null && lastClientY !== null) {
        const dx = (e.clientX - lastClientX) / vw;
        const dy = (e.clientY - lastClientY) / vh;
        velX = THREE.MathUtils.clamp(velX + dx * 2.2, -0.35, 0.35);
        velY = THREE.MathUtils.clamp(velY + dy * 2.2, -0.35, 0.35);
      }
      lastClientX = e.clientX;
      lastClientY = e.clientY;
    };

    const onCanvasPointerDown = () => {
      if (pausedRef.current) return;
      spinVelocityRef.current = Math.min(spinVelocityRef.current + 3.6, 7.5);
    };

    window.addEventListener("pointermove", onWindowPointerMove, { passive: true });
    container.addEventListener("pointerdown", onCanvasPointerDown);

    // Responsive sizing
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, Math.floor(entry.contentRect.width));
        const h = Math.max(1, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
        renderer.render(scene, camera);
      }
    });
    resizeObserver.observe(container);

    // THREE.Timer (r186 standard)
    const timer = new THREE.Timer();
    timer.connect(document);

    mixer.update(0);
    renderer.render(scene, camera);

    let spinOffset = 0;

    const animate = () => {
      timer.update();
      if (pausedRef.current) return;

      const delta = Math.min(timer.getDelta(), 0.1);
      const elapsed = timer.getElapsed();

      mixer.update(delta);

      // Decay pointer velocity and click impulse smoothly
      velX = THREE.MathUtils.damp(velX, 0, 5, delta);
      velY = THREE.MathUtils.damp(velY, 0, 5, delta);
      spinVelocityRef.current = THREE.MathUtils.damp(spinVelocityRef.current, 0, 3.2, delta);
      spinOffset += spinVelocityRef.current * delta;

      // Global parallax + velocity-reactive tilt on root assembly
      const desiredRotX = targetRotX + velY * 0.45;
      const desiredRotY = targetRotY + Math.sin(elapsed * 0.35) * 0.14 + spinOffset;

      root.rotation.x = THREE.MathUtils.damp(root.rotation.x, desiredRotX, 4.5, delta);
      root.rotation.y = THREE.MathUtils.damp(root.rotation.y, desiredRotY, 4.5, delta);
      root.rotation.z = THREE.MathUtils.damp(root.rotation.z, -velX * 0.4, 5, delta);

      // Secondary parallax layer: flashcards & brass arc drift with extra depth
      cardsGroup.rotation.y = THREE.MathUtils.damp(
        cardsGroup.rotation.y,
        targetRotY * 0.35 + Math.cos(elapsed * 0.28) * 0.1,
        3.5,
        delta,
      );
      cardsGroup.position.x = THREE.MathUtils.damp(cardsGroup.position.x, targetRotY * 0.22, 4, delta);
      cardsGroup.position.y = THREE.MathUtils.damp(cardsGroup.position.y, -targetRotX * 0.18, 4, delta);

      brassRing.rotation.z += delta * 0.12;
      heroBook.rotation.y = -0.42 + Math.sin(elapsed * 0.5) * 0.08;

      renderer.render(scene, camera);
    };

    renderer.setAnimationLoop(animate);

    return () => {
      renderer.setAnimationLoop(null);
      timer.dispose();
      mixer.stopAllAction();
      mixer.uncacheRoot(root);
      themeObserver.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", onWindowPointerMove);
      container.removeEventListener("pointerdown", onCanvasPointerDown);

      envTarget.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  function togglePause() {
    const next = !pausedRef.current;
    pausedRef.current = next;
    setIsPaused(next);
  }

  return (
    <div className={`relative w-full ${className}`}>
      <div
        ref={containerRef}
        className="aspect-[5/4] w-full cursor-pointer select-none"
        role="img"
        aria-label="Interactive 3D floating academic books and flashcards sculpture"
      />

      {webglError && (
        <div className="flex aspect-[5/4] items-center justify-center p-6 text-center text-sm text-ink-secondary">
          3D canvas unavailable in this browser context.
        </div>
      )}

      <button
        type="button"
        onClick={togglePause}
        aria-pressed={isPaused}
        aria-label={isPaused ? "Resume 3D animation" : "Pause 3D animation"}
        title={isPaused ? "Resume 3D animation" : "Pause 3D animation"}
        className="absolute bottom-2 right-2 inline-flex h-10 w-10 items-center justify-center rounded-lg text-ink-muted opacity-65 transition-opacity hover:bg-subtle hover:text-ink hover:opacity-100"
      >
        {isPaused ? (
          <Play className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Pause className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
