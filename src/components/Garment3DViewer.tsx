"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RotateCw, ZoomIn, ZoomOut } from "lucide-react";
import { GarmentStyle, Locale } from "@/types/store";

interface Garment3DViewerProps {
  colorHex: string;
  style: GarmentStyle;
  grammageGsm: number;
  locale: Locale;
}

/**
 * Visualisation 3D WebGL (Three.js) :
 * - Multi-angles interactifs (glisser-déposer + boutons Face / Dos / Profil G / Profil D)
 * - Changement de coloris temps réel
 * - Jauge visuelle du grammage vérifié (issu des données produit)
 */
export function Garment3DViewer({
  colorHex,
  style,
  grammageGsm,
  locale,
}: Garment3DViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const materialRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const groupRef = useRef<THREE.Group | null>(null);
  const [webglError, setWebglError] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const autoRotateRef = useRef(true);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    if (materialRef.current) {
      materialRef.current.color.set(colorHex);
    }
  }, [colorHex]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setWebglError(true);
      return;
    }

    const width = container.clientWidth || 400;
    const height = container.clientHeight || 400;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0, 0.15, 4.6);
    cameraRef.current = camera;

    const ambient = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0xfff5e8, 1.35);
    keyLight.position.set(3, 4, 5);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xc86d3b, 0.5);
    rimLight.position.set(-4, 2, -3);
    scene.add(rimLight);

    const group = new THREE.Group();
    groupRef.current = group;

    const fabricMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(colorHex),
      roughness: grammageGsm >= 240 ? 0.9 : 0.78,
      metalness: 0.03,
    });
    materialRef.current = fabricMat;

    const isOversize = style === "oversize";
    const thicknessScale = grammageGsm >= 240 ? 0.52 : 0.45;
    const torsoWidth = isOversize ? 1.56 : 1.32;
    const torsoGeo = new THREE.CylinderGeometry(torsoWidth * 0.48, torsoWidth * 0.5, 2.05, 36);
    torsoGeo.scale(1.1, 1, thicknessScale);
    const torso = new THREE.Mesh(torsoGeo, fabricMat);
    group.add(torso);

    const sleeveLen = isOversize ? 0.94 : 0.72;
    const sleeveGeo = new THREE.CylinderGeometry(0.28, 0.24, sleeveLen, 24);
    const leftSleeve = new THREE.Mesh(sleeveGeo, fabricMat);
    leftSleeve.position.set(-torsoWidth * 0.62, 0.55, 0);
    leftSleeve.rotation.z = isOversize ? 0.78 : 0.65;
    group.add(leftSleeve);

    const rightSleeve = new THREE.Mesh(sleeveGeo, fabricMat);
    rightSleeve.position.set(torsoWidth * 0.62, 0.55, 0);
    rightSleeve.rotation.z = isOversize ? -0.78 : -0.65;
    group.add(rightSleeve);

    const collarGeo = new THREE.TorusGeometry(0.32, grammageGsm >= 240 ? 0.075 : 0.06, 16, 36);
    const collar = new THREE.Mesh(collarGeo, fabricMat);
    collar.position.set(0, 1.03, 0.02);
    collar.rotation.x = Math.PI / 2;
    collar.scale.set(1.15, 0.65, 1);
    group.add(collar);

    const emblemGeo = new THREE.BoxGeometry(0.22, 0.22, 0.04);
    const emblemMat = new THREE.MeshStandardMaterial({
      color: 0xc86d3b,
      roughness: 0.4,
      metalness: 0.35,
    });
    const emblem = new THREE.Mesh(emblemGeo, emblemMat);
    emblem.position.set(0.28, 0.42, thicknessScale * 0.78);
    group.add(emblem);

    scene.add(group);

    let dragging = false;
    let prevX = 0;
    let prevY = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      group.rotation.y += dx * 0.012;
      group.rotation.x = Math.max(-0.5, Math.min(0.5, group.rotation.x + dy * 0.008));
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerUp = () => {
      dragging = false;
    };

    const handleResize = () => {
      if (!container || !renderer || !cameraRef.current) return;
      const width = container.clientWidth || 400;
      const height = container.clientHeight || 400;
      renderer.setSize(width, height);
      cameraRef.current.aspect = width / height;
      cameraRef.current.updateProjectionMatrix();
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("resize", handleResize);

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (autoRotateRef.current && !dragging) {
        group.rotation.y += 0.006;
      }
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("resize", handleResize);
      renderer.dispose();
    };
  }, [style, grammageGsm]);

  const adjustZoom = (delta: number) => {
    if (!cameraRef.current) return;
    cameraRef.current.position.z = Math.max(
      2.8,
      Math.min(6.5, cameraRef.current.position.z + delta)
    );
  };

  const setAngle = (radY: number) => {
    setAutoRotate(false);
    if (groupRef.current) {
      groupRef.current.rotation.y = radY;
      groupRef.current.rotation.x = 0;
    }
  };

  const densityPct = Math.min(100, Math.max(20, Math.round(((grammageGsm - 150) / 130) * 100)));
  const densityLabel =
    grammageGsm >= 245
      ? locale === "fr"
        ? "Heavyweight structuré"
        : "Structured Heavyweight"
      : grammageGsm >= 210
      ? locale === "fr"
        ? "Épais & opaque"
        : "Dense & Opaque"
      : locale === "fr"
      ? "Fluide & respirant"
      : "Fluid & Breathable";

  if (webglError) {
    return (
      <div className="flex aspect-square flex-col items-center justify-center bg-zinc-100 p-6 text-center text-sm text-zinc-700 sm:rounded-2xl">
        <p className="font-bold text-zinc-950">
          {locale === "fr"
            ? "Aperçu 3D WebGL indisponible sur cet appareil."
            : "3D WebGL preview unavailable on this device."}
        </p>
      </div>
    );
  }

  return (
    <div className="relative aspect-square overflow-hidden bg-gradient-to-b from-zinc-100 to-zinc-200/80 sm:rounded-2xl max-h-[60vh] md:max-h-[70vh]">
      <div ref={containerRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      {/* Top-right Grammage / Density Indicator */}
      <div className="pointer-events-none absolute right-3 top-14 w-44 rounded-xl bg-white/95 p-2.5 shadow-sm backdrop-blur-sm">
        <div className="flex items-center justify-between text-[10px] font-extrabold uppercase text-zinc-900">
          <span>Grammage</span>
          <span className="text-copper-700">{grammageGsm} g/m²</span>
        </div>
        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200">
          <div className="h-full rounded-full bg-zinc-950" style={{ width: `${densityPct}%` }} />
        </div>
        <p className="mt-1 text-[10px] font-medium text-zinc-500">{densityLabel}</p>
      </div>

      {/* Bottom Angle Presets + Zoom */}
      <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 rounded-xl bg-white/90 p-1 shadow-sm backdrop-blur-sm">
          {[
            { label: "Face", rad: 0 },
            { label: "Profil", rad: Math.PI / 2 },
            { label: "Dos", rad: Math.PI },
            { label: "3/4", rad: -Math.PI / 4 },
          ].map((a) => (
            <button
              key={a.label}
              type="button"
              onClick={() => setAngle(a.rad)}
              className="rounded-lg px-2 py-1 text-[10px] font-extrabold uppercase text-zinc-800 hover:bg-zinc-950 hover:text-white"
            >
              {a.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className={`rounded-lg p-2 shadow-sm transition ${
              autoRotate ? "bg-copper-600 text-white" : "bg-white text-zinc-900"
            }`}
            title="Auto-rotation"
          >
            <RotateCw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => adjustZoom(-0.5)}
            className="rounded-lg bg-white p-2 text-zinc-900 shadow-sm hover:bg-zinc-100"
            title="Zoom +"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => adjustZoom(0.5)}
            className="rounded-lg bg-white p-2 text-zinc-900 shadow-sm hover:bg-zinc-100"
            title="Zoom -"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
