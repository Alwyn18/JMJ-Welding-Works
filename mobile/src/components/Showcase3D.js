import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useAppTheme } from '../context/ThemeContext';
import { resolveMediaUrl } from '../api/client';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/theme';
import { AmbientGlowOrb, FabricationIllustration } from './Artwork';
import { buildParametricModelMesh, resolveBlueprintSpec } from './model3d/builders';

export const MATERIAL_GRADES = [
  { code: 'MS', label: 'Mild Steel (MS)', metalnessBoost: 0 },
  { code: 'SS_202', label: 'SS 202', metalnessBoost: 0.14 },
  { code: 'SS_304', label: 'SS 304', metalnessBoost: 0.22 },
  { code: 'SS_316', label: 'SS 316 Marine', metalnessBoost: 0.26 },
];

export const COLOUR_FINISHES = [
  { key: 'MATTE_BLACK', label: 'Matte Black', swatch: '#21242A', accent: '#C97A32', metalness: 0.56, roughness: 0.48 },
  { key: 'GLOSSY_BLACK', label: 'Glossy Black', swatch: '#14161A', accent: '#E2A24E', metalness: 0.78, roughness: 0.14 },
  { key: 'WHITE', label: 'White', swatch: '#F3F4F6', accent: '#C97A32', metalness: 0.36, roughness: 0.38 },
  { key: 'SILVER', label: 'Silver', swatch: '#CFD5DC', accent: '#C97A32', metalness: 0.9, roughness: 0.22 },
  { key: 'GOLDEN', label: 'Golden', swatch: '#D4A346', accent: '#23262B', metalness: 0.88, roughness: 0.24 },
  { key: 'BRONZE', label: 'Bronze', swatch: '#9D5D28', accent: '#23262B', metalness: 0.84, roughness: 0.26 },
  { key: 'BROWN', label: 'Brown', swatch: '#5C3B28', accent: '#D89A58', metalness: 0.52, roughness: 0.42 },
  { key: 'CUSTOM', label: 'Custom Colour', swatch: '#2E4A62', accent: '#E5A962', metalness: 0.62, roughness: 0.34 },
];

export const FINISHING_OPTIONS = [
  { key: 'PRIMER', label: 'Primer Coating', metalnessDelta: -0.22, roughness: 0.68 },
  { key: 'ENAMEL', label: 'Enamel Painting', metalnessDelta: -0.06, roughness: 0.28 },
  { key: 'POWDER', label: 'Powder Coating', metalnessDelta: 0.0, roughness: 0.38 },
  { key: 'SS_POLISHED', label: 'Polished Stainless Steel', metalnessDelta: 0.28, roughness: 0.09 },
  { key: 'SS_BRUSHED', label: 'Brushed Stainless Steel', metalnessDelta: 0.22, roughness: 0.24 },
];

const CAMERA_PRESETS = [
  { key: 'iso', label: '3/4 View', rotX: 0.22, rotY: -0.48 },
  { key: 'front', label: 'Front', rotX: 0.04, rotY: 0 },
  { key: 'side', label: 'Side', rotX: 0.08, rotY: Math.PI / 2 },
  { key: 'top', label: 'Top', rotX: 1.05, rotY: 0 },
];

export { resolveBlueprintSpec };

function MetalCanvasStage({
  blueprint = 'gate-sliding',
  modelUrl = null,
  categorySlug = 'ms-gates-grills-railings',
  materialCode = 'MS',
  finishKey = 'MATTE_BLACK',
  customHex = '#2E4A62',
  surfaceFinishKey = 'POWDER',
  widthScale = 1,
  heightScale = 1,
  lengthScale = 1,
  thicknessScale = 1,
  variationIdx = 0,
  height = 290,
  isFullscreen = false,
  onToggleFullscreen,
}) {
  const containerRef = useRef(null);
  const rotationRef = useRef({ x: 0.22, y: -0.48, targetX: 0.22, targetY: -0.48, dragging: false });
  const panRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });
  const dragStartRef = useRef({ x: 0, y: 0, rotX: 0, rotY: 0, panX: 0, panY: 0, mode: 'orbit' });
  const pinchDistRef = useRef(null);

  const [autoSpin, setAutoSpin] = useState(true);
  const [panMode, setPanMode] = useState(false);
  const [activeAngle, setActiveAngle] = useState('iso');
  const autoSpinRef = useRef(true);
  const panModeRef = useRef(false);
  const [zoom, setZoom] = useState(1);
  const zoomRef = useRef(1);
  const liveScaleRef = useRef({ w: widthScale, h: heightScale, l: lengthScale });
  const materialObjsRef = useRef(null);
  const [webglReady, setWebglReady] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [loadProgress, setLoadProgress] = useState(null);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
  }, [autoSpin]);

  useEffect(() => {
    panModeRef.current = panMode;
  }, [panMode]);

  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  useEffect(() => {
    liveScaleRef.current = {
      w: Math.max(0.65, Math.min(1.55, widthScale)),
      h: Math.max(0.65, Math.min(1.55, heightScale)),
      l: Math.max(0.65, Math.min(1.55, lengthScale)),
    };
  }, [widthScale, heightScale, lengthScale]);

  const resolvedColorHex = useMemo(() => {
    const col = COLOUR_FINISHES.find((f) => f.key === finishKey) || COLOUR_FINISHES[0];
    if (finishKey === 'CUSTOM' && /^#[0-9A-Fa-f]{6}$/.test(customHex.trim())) {
      return customHex.trim();
    }
    return col.swatch;
  }, [finishKey, customHex]);

  // Smooth live PBR update without tearing down WebGL context
  useEffect(() => {
    const mats = materialObjsRef.current;
    if (!mats) return;
    const col = COLOUR_FINISHES.find((f) => f.key === finishKey) || COLOUR_FINISHES[0];
    const grade = MATERIAL_GRADES.find((g) => g.code === materialCode) || MATERIAL_GRADES[0];
    const surf = FINISHING_OPTIONS.find((s) => s.key === surfaceFinishKey) || FINISHING_OPTIONS[2];

    mats.primaryMat.color.set(resolvedColorHex);
    mats.primaryMat.metalness = Math.max(0.15, Math.min(0.98, col.metalness + grade.metalnessBoost * 0.4 + surf.metalnessDelta * 0.5));
    mats.primaryMat.roughness = Math.max(0.08, Math.min(0.85, (col.roughness + surf.roughness) * 0.5 - grade.metalnessBoost * 0.15));
    mats.primaryMat.needsUpdate = true;
    mats.accentMat.color.set(col.accent);
    mats.accentMat.needsUpdate = true;
  }, [finishKey, resolvedColorHex, materialCode, surfaceFinishKey]);

  useEffect(() => {
    if (Platform.OS !== 'web' || !containerRef.current) return undefined;

    let disposed = false;
    let frameId = null;
    let renderer = null;
    let resizeObserver = null;
    let modelGroup = null;
    let cleanListeners = null;

    (async () => {
      try {
        const THREE = await import('three');
        if (disposed || !containerRef.current) return;

        const host = containerRef.current;
        const width = Math.max(host.clientWidth || 320, 200);
        const canvasHeight = Math.max(host.clientHeight || height, 180);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(36, width / canvasHeight, 0.1, 100);
        camera.position.set(0, 0.52, 5.6);

        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(width, canvasHeight);
        renderer.setClearColor(0x000000, 0);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.24;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        host.innerHTML = '';
        const dom = renderer.domElement;
        dom.style.width = '100%';
        dom.style.height = '100%';
        dom.style.display = 'block';
        dom.style.cursor = 'grab';
        dom.style.touchAction = 'none';
        host.appendChild(dom);

        // Studio three-point lighting + crisp directional shadows
        const hemi = new THREE.HemisphereLight(0xf6f8fc, 0x3a2c20, 1.32);
        scene.add(hemi);

        const keyLight = new THREE.DirectionalLight(0xfff5e8, 2.5);
        keyLight.position.set(4.5, 6.8, 5.2);
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.width = 1024;
        keyLight.shadow.mapSize.height = 1024;
        keyLight.shadow.camera.near = 1;
        keyLight.shadow.camera.far = 20;
        keyLight.shadow.camera.left = -3.2;
        keyLight.shadow.camera.right = 3.2;
        keyLight.shadow.camera.top = 3.2;
        keyLight.shadow.camera.bottom = -3.2;
        scene.add(keyLight);

        const rimLight = new THREE.DirectionalLight(0xaac8ff, 1.65);
        rimLight.position.set(-5, 3, -4);
        scene.add(rimLight);

        const accentPoint = new THREE.PointLight(0xd98a3e, 2.1, 16);
        accentPoint.position.set(2.4, -1.2, 3.2);
        scene.add(accentPoint);

        const col = COLOUR_FINISHES.find((f) => f.key === finishKey) || COLOUR_FINISHES[0];
        const grade = MATERIAL_GRADES.find((g) => g.code === materialCode) || MATERIAL_GRADES[0];
        const surf = FINISHING_OPTIONS.find((s) => s.key === surfaceFinishKey) || FINISHING_OPTIONS[2];

        const primaryMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(resolvedColorHex),
          metalness: Math.max(0.15, Math.min(0.98, col.metalness + grade.metalnessBoost * 0.4 + surf.metalnessDelta * 0.5)),
          roughness: Math.max(0.08, Math.min(0.85, (col.roughness + surf.roughness) * 0.5 - grade.metalnessBoost * 0.15)),
        });
        const accentMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(col.accent),
          metalness: 0.88,
          roughness: 0.24,
        });
        const glassMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#9EC5D8'),
          transparent: true,
          opacity: 0.36,
          roughness: 0.08,
          metalness: 0.12,
        });
        materialObjsRef.current = { primaryMat, accentMat, glassMat };

        modelGroup = new THREE.Group();
        scene.add(modelGroup);

        const attachProceduralFallback = () => {
          const proc = buildParametricModelMesh(THREE, {
            blueprint,
            mat: primaryMat,
            accentMat,
            glassMat,
            widthScale: liveScaleRef.current.w,
            heightScale: liveScaleRef.current.h,
            lengthScale: liveScaleRef.current.l,
            thicknessScale,
            variationIdx,
          });
          modelGroup.add(proc);
        };

        if (modelUrl) {
          setLoadProgress(5);
          try {
            const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
            const loader = new GLTFLoader();
            const resolvedUrl = resolveMediaUrl(modelUrl);
            loader.load(
              resolvedUrl,
              (gltf) => {
                if (disposed || !gltf?.scene) return;
                const root = gltf.scene;
                const box = new THREE.Box3().setFromObject(root);
                const size = new THREE.Vector3();
                const center = new THREE.Vector3();
                box.getSize(size);
                box.getCenter(center);
                const maxExtent = Math.max(size.x, size.y, size.z, 0.01);
                const norm = 2.4 / maxExtent;
                root.position.sub(center.multiplyScalar(norm));
                root.scale.setScalar(norm);
                root.traverse((obj) => {
                  if (obj.isMesh) {
                    obj.castShadow = true;
                    obj.receiveShadow = true;
                    if (!obj.material?.map) {
                      obj.material = primaryMat;
                    }
                  }
                });
                modelGroup.add(root);
                setLoadProgress(null);
              },
              (xhr) => {
                if (!disposed && xhr.total > 0) {
                  setLoadProgress(Math.min(99, Math.round((xhr.loaded / xhr.total) * 100)));
                }
              },
              () => {
                if (!disposed) {
                  setLoadProgress(null);
                  attachProceduralFallback();
                }
              }
            );
          } catch {
            setLoadProgress(null);
            attachProceduralFallback();
          }
        } else {
          attachProceduralFallback();
        }

        // Realistic ground shadow plane
        const shadowPlaneGeo = new THREE.PlaneGeometry(8, 8);
        const shadowPlaneMat = new THREE.ShadowMaterial({ opacity: 0.22 });
        const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
        shadowPlane.rotation.x = -Math.PI / 2;
        shadowPlane.position.y = -1.28;
        shadowPlane.receiveShadow = true;
        scene.add(shadowPlane);

        const onPointerDown = (e) => {
          const isRightOrPan = e.button === 2 || e.shiftKey || panModeRef.current;
          rotationRef.current.dragging = true;
          dom.style.cursor = isRightOrPan ? 'move' : 'grabbing';
          dragStartRef.current = {
            x: e.clientX,
            y: e.clientY,
            rotX: rotationRef.current.targetX,
            rotY: rotationRef.current.targetY,
            panX: panRef.current.targetX,
            panY: panRef.current.targetY,
            mode: isRightOrPan ? 'pan' : 'orbit',
          };
          dom.setPointerCapture?.(e.pointerId);
        };

        const onPointerMove = (e) => {
          if (!rotationRef.current.dragging) return;
          const dx = e.clientX - dragStartRef.current.x;
          const dy = e.clientY - dragStartRef.current.y;
          if (dragStartRef.current.mode === 'pan') {
            panRef.current.targetX = Math.max(-1.6, Math.min(1.6, dragStartRef.current.panX + dx * 0.006));
            panRef.current.targetY = Math.max(-1.2, Math.min(1.2, dragStartRef.current.panY - dy * 0.006));
          } else {
            rotationRef.current.targetY = dragStartRef.current.rotY + dx * 0.012;
            rotationRef.current.targetX = Math.max(-0.85, Math.min(1.2, dragStartRef.current.rotX + dy * 0.009));
          }
        };

        const onPointerUp = () => {
          rotationRef.current.dragging = false;
          dom.style.cursor = panModeRef.current ? 'move' : 'grab';
        };

        const onWheel = (e) => {
          e.preventDefault();
          const delta = e.deltaY > 0 ? -0.09 : 0.09;
          setZoom((prev) => Math.max(0.6, Math.min(1.85, Number((prev + delta).toFixed(2)))));
        };

        const onTouchStart = (e) => {
          if (e.touches && e.touches.length === 2) {
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            pinchDistRef.current = Math.hypot(dx, dy);
          }
        };

        const onTouchMove = (e) => {
          if (e.touches && e.touches.length === 2 && pinchDistRef.current) {
            e.preventDefault();
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            const nextDist = Math.hypot(dx, dy);
            const ratio = nextDist / pinchDistRef.current;
            pinchDistRef.current = nextDist;
            setZoom((prev) => Math.max(0.6, Math.min(1.85, Number((prev * ratio).toFixed(2)))));
          }
        };

        const onTouchEnd = () => {
          pinchDistRef.current = null;
        };

        const onContextLost = (e) => {
          e.preventDefault();
          if (!disposed) setWebglFailed(true);
        };

        dom.addEventListener('pointerdown', onPointerDown);
        dom.addEventListener('pointermove', onPointerMove);
        dom.addEventListener('pointerup', onPointerUp);
        dom.addEventListener('pointercancel', onPointerUp);
        dom.addEventListener('wheel', onWheel, { passive: false });
        dom.addEventListener('touchstart', onTouchStart, { passive: true });
        dom.addEventListener('touchmove', onTouchMove, { passive: false });
        dom.addEventListener('touchend', onTouchEnd);
        dom.addEventListener('webglcontextlost', onContextLost);

        cleanListeners = () => {
          dom.removeEventListener('pointerdown', onPointerDown);
          dom.removeEventListener('pointermove', onPointerMove);
          dom.removeEventListener('pointerup', onPointerUp);
          dom.removeEventListener('pointercancel', onPointerUp);
          dom.removeEventListener('wheel', onWheel);
          dom.removeEventListener('touchstart', onTouchStart);
          dom.removeEventListener('touchmove', onTouchMove);
          dom.removeEventListener('touchend', onTouchEnd);
          dom.removeEventListener('webglcontextlost', onContextLost);
        };

        if (typeof ResizeObserver !== 'undefined') {
          resizeObserver = new ResizeObserver(() => {
            if (!containerRef.current || !renderer) return;
            const w = Math.max(containerRef.current.clientWidth || 300, 200);
            const h = Math.max(containerRef.current.clientHeight || height, 180);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h);
          });
          resizeObserver.observe(host);
        }

        let clockTime = 0;
        const animate = () => {
          if (disposed) return;
          frameId = requestAnimationFrame(animate);
          clockTime += 0.016;

          if (!rotationRef.current.dragging && autoSpinRef.current) {
            rotationRef.current.targetY += 0.0065;
          }

          rotationRef.current.x += (rotationRef.current.targetX - rotationRef.current.x) * 0.12;
          rotationRef.current.y += (rotationRef.current.targetY - rotationRef.current.y) * 0.12;
          panRef.current.x += (panRef.current.targetX - panRef.current.x) * 0.14;
          panRef.current.y += (panRef.current.targetY - panRef.current.y) * 0.14;

          modelGroup.rotation.x = rotationRef.current.x;
          modelGroup.rotation.y = rotationRef.current.y;
          modelGroup.position.x = panRef.current.x;
          modelGroup.position.y = panRef.current.y + Math.sin(clockTime * 1.4) * 0.03;

          modelGroup.scale.x += (liveScaleRef.current.w - modelGroup.scale.x) * 0.14;
          modelGroup.scale.y += (liveScaleRef.current.h - modelGroup.scale.y) * 0.14;
          modelGroup.scale.z += (liveScaleRef.current.l - modelGroup.scale.z) * 0.14;

          const targetZ = 5.6 / zoomRef.current;
          camera.position.z += (targetZ - camera.position.z) * 0.12;

          renderer.render(scene, camera);
        };

        setWebglReady(true);
        animate();
      } catch {
        if (!disposed) setWebglFailed(true);
      }
    })();

    return () => {
      disposed = true;
      materialObjsRef.current = null;
      if (frameId) cancelAnimationFrame(frameId);
      if (resizeObserver) resizeObserver.disconnect();
      if (cleanListeners) cleanListeners();
      if (modelGroup) {
        modelGroup.traverse((obj) => {
          if (obj.geometry) obj.geometry.dispose();
        });
      }
      if (renderer) renderer.dispose();
    };
  }, [blueprint, modelUrl, thicknessScale, variationIdx, height]);

  const handleResetView = () => {
    setActiveAngle('iso');
    rotationRef.current.targetX = 0.22;
    rotationRef.current.targetY = -0.48;
    panRef.current.targetX = 0;
    panRef.current.targetY = 0;
    setPanMode(false);
    setZoom(1);
    setAutoSpin(true);
  };

  const applyCameraPreset = (preset) => {
    setActiveAngle(preset.key);
    setAutoSpin(false);
    rotationRef.current.targetX = preset.rotX;
    rotationRef.current.targetY = preset.rotY;
    panRef.current.targetX = 0;
    panRef.current.targetY = 0;
  };

  return (
    <View style={[styles.viewerWrap, { height }, isFullscreen && styles.viewerFullscreen]}>
      <AmbientGlowOrb size={isFullscreen ? 360 : 240} style={styles.viewerGlow} />

      {Platform.OS === 'web' && !webglFailed ? (
        <View
          ref={containerRef}
          style={[styles.canvasHost, { height, opacity: webglReady ? 1 : 0 }]}
        />
      ) : null}

      {Platform.OS !== 'web' || webglFailed || !webglReady ? (
        <View style={[styles.fallbackBox, { height }]}>
          <FabricationIllustration categorySlug={categorySlug} dark={false} height={height - 24} />
          {Platform.OS !== 'web' || webglFailed ? (
            <Text style={styles.fallbackHint}>Interactive schematic preview (WebGL 3D available on supported devices)</Text>
          ) : null}
        </View>
      ) : null}

      <View style={styles.viewerHudTop}>
        <View style={styles.orbitBadge}>
          <Ionicons name={panMode ? 'move-outline' : 'cube-outline'} size={13} color={COLORS.obsidian} />
          <Text style={styles.orbitBadgeText}>
            {loadProgress !== null
              ? `Loading 3D · ${loadProgress}%`
              : panMode
              ? 'Pan Mode • Drag to Move'
              : '3D • Drag / Scroll / Pinch'}
          </Text>
        </View>

        {onToggleFullscreen ? (
          <Pressable onPress={onToggleFullscreen} style={styles.hudIconBtn}>
            <Ionicons name={isFullscreen ? 'contract-outline' : 'expand-outline'} size={14} color={COLORS.obsidian} />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.viewerHudBottomRow}>
        <View style={styles.anglePresetBar}>
          {CAMERA_PRESETS.map((preset) => {
            const active = activeAngle === preset.key && !autoSpin;
            return (
              <Pressable
                key={preset.key}
                onPress={() => applyCameraPreset(preset)}
                style={[styles.angleBtn, active && styles.angleBtnActive]}
              >
                <Text style={[styles.angleBtnText, active && styles.angleBtnTextActive]}>{preset.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.hudControlsGroup}>
          <Pressable onPress={() => setPanMode((p) => !p)} style={[styles.hudIconBtn, panMode && styles.hudIconBtnActive]}>
            <Ionicons name="move" size={13} color={panMode ? '#FFFFFF' : COLORS.obsidian} />
          </Pressable>
          <Pressable onPress={() => setAutoSpin((s) => !s)} style={[styles.hudIconBtn, autoSpin && styles.hudIconBtnActive]}>
            <Ionicons name={autoSpin ? 'pause' : 'play'} size={13} color={autoSpin ? '#FFFFFF' : COLORS.obsidian} />
          </Pressable>
          <Pressable onPress={() => setZoom((z) => Math.min(1.85, Number((z + 0.16).toFixed(2))))} style={styles.hudIconBtn}>
            <Ionicons name="add" size={14} color={COLORS.obsidian} />
          </Pressable>
          <Pressable onPress={() => setZoom((z) => Math.max(0.6, Number((z - 0.16).toFixed(2))))} style={styles.hudIconBtn}>
            <Ionicons name="remove" size={14} color={COLORS.obsidian} />
          </Pressable>
          <Pressable onPress={handleResetView} style={styles.hudIconBtn}>
            <Ionicons name="refresh" size={13} color={COLORS.obsidian} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export function InteractiveMetal3DViewer(props) {
  const [fullscreen, setFullscreen] = useState(false);
  const { height: winHeight } = useWindowDimensions();

  return (
    <>
      <MetalCanvasStage {...props} onToggleFullscreen={() => setFullscreen(true)} />
      <Modal
        visible={fullscreen}
        animationType="fade"
        transparent={false}
        onRequestClose={() => setFullscreen(false)}
      >
        <View style={styles.fullscreenBackdrop}>
          <MetalCanvasStage
            {...props}
            height={Math.max(460, winHeight - 40)}
            isFullscreen
            onToggleFullscreen={() => setFullscreen(false)}
          />
        </View>
      </Modal>
    </>
  );
}

/**
 * Reusable interactive Material Grade, 8 Colours, 5 Surface Finishes, Design Variations,
 * Product-Aware Dimensions & Quantity 3D Configurator.
 */
export function Product3DConfigurator({
  product,
  onConfigChange,
  onMaterialChange,
  onFinishChange,
  onDimensionsChange,
  compact = false,
}) {
  const spec = useMemo(() => resolveBlueprintSpec(product), [product]);

  // Offer ONLY compatible materials configured on this product (fallback cleanly if missing)
  const compatibleGrades = useMemo(() => {
    const prodCodes = (product?.materials || []).map((m) => m.code);
    const isSsOnly = String(product?.slug || '').toLowerCase().startsWith('ss-') || String(product?.name || '').toLowerCase().startsWith('ss ');
    const filtered = MATERIAL_GRADES.filter((g) => {
      if (isSsOnly && g.code === 'MS') return false;
      if (prodCodes.length > 0) return prodCodes.includes(g.code);
      return true;
    });
    return filtered.length > 0 ? filtered : MATERIAL_GRADES;
  }, [product?.id, product?.materials, product?.slug, product?.name]);

  const initialMat = useMemo(() => {
    const isSs = String(product?.category?.slug || '').includes('ss-') || String(product?.slug || '').startsWith('ss-');
    if (isSs) {
      return compatibleGrades.find((g) => g.code === 'SS_304')?.code || compatibleGrades[0]?.code || 'SS_304';
    }
    return compatibleGrades[0]?.code || 'MS';
  }, [compatibleGrades, product?.category?.slug, product?.slug]);

  const [materialCode, setMaterialCode] = useState(initialMat);
  const [finishKey, setFinishKey] = useState(initialMat.startsWith('SS_') ? 'SILVER' : 'MATTE_BLACK');
  const [customHex, setCustomHex] = useState('#2E4A62');
  const [surfaceFinishKey, setSurfaceFinishKey] = useState(initialMat.startsWith('SS_') ? 'SS_BRUSHED' : 'POWDER');
  const [lengthFt, setLengthFt] = useState(spec.defaultL || spec.defaultW);
  const [widthFt, setWidthFt] = useState(spec.defaultW);
  const [heightFt, setHeightFt] = useState(spec.defaultH);
  const [thicknessMm, setThicknessMm] = useState(spec.defaultThicknessMm);
  const [quantity, setQuantity] = useState(1);
  const [variationIdx, setVariationIdx] = useState(0);

  const emitAll = (overrides = {}) => {
    const mat = overrides.materialCode ?? materialCode;
    const fKey = overrides.finishKey ?? finishKey;
    const cHex = overrides.customHex ?? customHex;
    const sfKey = overrides.surfaceFinishKey ?? surfaceFinishKey;
    const len = overrides.lengthFt ?? lengthFt;
    const wid = overrides.widthFt ?? widthFt;
    const hgt = overrides.heightFt ?? heightFt;
    const thk = overrides.thicknessMm ?? thicknessMm;
    const qty = overrides.quantity ?? quantity;
    const vIdx = overrides.variationIdx ?? variationIdx;

    const colObj = COLOUR_FINISHES.find((c) => c.key === fKey) || COLOUR_FINISHES[0];
    const surfObj = FINISHING_OPTIONS.find((s) => s.key === sfKey) || FINISHING_OPTIONS[2];
    const variationName = spec.variations[vIdx] || spec.variations[0] || 'Standard Spec';
    const colourLabel = fKey === 'CUSTOM' ? `Custom (${cHex})` : colObj.label;

    onMaterialChange?.(mat);
    onFinishChange?.({ ...colObj, finishingName: `${surfObj.label} (${colourLabel})` });
    const dimPayload = {
      dimMode: spec.dimMode,
      lengthFt: len,
      widthFt: wid,
      heightFt: hgt,
      thicknessMm: thk,
      quantity: qty,
      variation: variationName,
      colourLabel,
      finishingLabel: surfObj.label,
    };
    onDimensionsChange?.(dimPayload);
    onConfigChange?.({
      ...dimPayload,
      materialCode: mat,
      finishKey: fKey,
      customHex: cHex,
      surfaceFinishKey: sfKey,
      combinedFinishing: `${surfObj.label} • ${colourLabel}`,
    });
  };

  useEffect(() => {
    const nextFin = initialMat.startsWith('SS_') ? 'SILVER' : 'MATTE_BLACK';
    const nextSurf = initialMat.startsWith('SS_') ? 'SS_BRUSHED' : 'POWDER';
    const nextL = spec.defaultL || spec.defaultW;
    setMaterialCode(initialMat);
    setFinishKey(nextFin);
    setSurfaceFinishKey(nextSurf);
    setLengthFt(nextL);
    setWidthFt(spec.defaultW);
    setHeightFt(spec.defaultH);
    setThicknessMm(spec.defaultThicknessMm);
    setQuantity(1);
    setVariationIdx(0);
    emitAll({
      materialCode: initialMat,
      finishKey: nextFin,
      surfaceFinishKey: nextSurf,
      lengthFt: nextL,
      widthFt: spec.defaultW,
      heightFt: spec.defaultH,
      thicknessMm: spec.defaultThicknessMm,
      quantity: 1,
      variationIdx: 0,
    });
  }, [product?.id]);

  const handleSelectMaterial = (code) => {
    let nextSurf = surfaceFinishKey;
    let nextCol = finishKey;
    if (code.startsWith('SS_') && (surfaceFinishKey === 'PRIMER' || surfaceFinishKey === 'ENAMEL')) {
      nextSurf = 'SS_BRUSHED';
      nextCol = 'SILVER';
    } else if (code === 'MS' && (surfaceFinishKey === 'SS_POLISHED' || surfaceFinishKey === 'SS_BRUSHED')) {
      nextSurf = 'POWDER';
    }
    setMaterialCode(code);
    setSurfaceFinishKey(nextSurf);
    setFinishKey(nextCol);
    emitAll({ materialCode: code, surfaceFinishKey: nextSurf, finishKey: nextCol });
  };

  const adjustVal = (type, delta) => {
    if (type === 'l') {
      const next = Number(Math.max(2, Math.min(80, lengthFt + delta)).toFixed(1));
      setLengthFt(next);
      emitAll({ lengthFt: next });
    } else if (type === 'w') {
      const next = Number(Math.max(1.5, Math.min(45, widthFt + delta)).toFixed(1));
      setWidthFt(next);
      emitAll({ widthFt: next });
    } else if (type === 'h') {
      const next = Number(Math.max(1, Math.min(25, heightFt + delta)).toFixed(1));
      setHeightFt(next);
      emitAll({ heightFt: next });
    } else if (type === 't') {
      const next = Number(Math.max(0.8, Math.min(8.0, thicknessMm + delta)).toFixed(1));
      setThicknessMm(next);
      emitAll({ thicknessMm: next });
    } else if (type === 'q') {
      const next = Math.max(1, Math.min(100, quantity + delta));
      setQuantity(next);
      emitAll({ quantity: next });
    }
  };

  // Scale axes intuitively depending on product dimension mode
  const viewerWidthScale =
    spec.dimMode === 'length_height' ? lengthFt / (spec.defaultL || spec.defaultW) : widthFt / spec.defaultW;
  const viewerLengthScale =
    spec.dimMode === 'l_w_h' || spec.dimMode === 'shed_l_w_h' ? lengthFt / (spec.defaultL || spec.defaultW) : 1;

  return (
    <View style={{ gap: 12 }}>
      <InteractiveMetal3DViewer
        blueprint={spec.blueprint}
        modelUrl={spec.modelUrl}
        categorySlug={product?.category?.slug}
        materialCode={materialCode}
        finishKey={finishKey}
        customHex={customHex}
        surfaceFinishKey={surfaceFinishKey}
        widthScale={viewerWidthScale}
        heightScale={heightFt / spec.defaultH}
        lengthScale={viewerLengthScale}
        thicknessScale={thicknessMm / spec.defaultThicknessMm}
        variationIdx={variationIdx}
        height={compact ? 250 : 320}
      />

      {/* Design Variation Selector */}
      {spec.variations.length > 0 ? (
        <View style={styles.cfgSection}>
          <Text style={styles.cfgLabel}>Design Variation</Text>
          <View style={styles.pillWrap}>
            {spec.variations.map((v, idx) => {
              const active = idx === variationIdx;
              return (
                <Pressable
                  key={v}
                  onPress={() => {
                    setVariationIdx(idx);
                    emitAll({ variationIdx: idx });
                  }}
                  style={[styles.choicePill, active && styles.choicePillActive]}
                >
                  <Text style={[styles.choiceText, active && styles.choiceTextActive]}>{v}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      {/* Compatible Material Grade Selection */}
      <View style={styles.cfgSection}>
        <Text style={styles.cfgLabel}>Compatible Materials</Text>
        <View style={styles.pillWrap}>
          {compatibleGrades.map((g) => {
            const active = materialCode === g.code;
            return (
              <Pressable
                key={g.code}
                onPress={() => handleSelectMaterial(g.code)}
                style={[styles.choicePill, active && styles.choicePillActive]}
              >
                <Text style={[styles.choiceText, active && styles.choiceTextActive]}>{g.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Surface Finishing Selector */}
      <View style={styles.cfgSection}>
        <Text style={styles.cfgLabel}>Surface Finishing</Text>
        <View style={styles.pillWrap}>
          {FINISHING_OPTIONS.map((surf) => {
            const active = surfaceFinishKey === surf.key;
            return (
              <Pressable
                key={surf.key}
                onPress={() => {
                  setSurfaceFinishKey(surf.key);
                  emitAll({ surfaceFinishKey: surf.key });
                }}
                style={[styles.choicePill, active && styles.choicePillActive]}
              >
                <Text style={[styles.choiceText, active && styles.choiceTextActive]}>{surf.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* 8-Colour Palette + Custom Hex */}
      <View style={styles.cfgSection}>
        <Text style={styles.cfgLabel}>Colour</Text>
        <View style={styles.pillWrap}>
          {COLOUR_FINISHES.map((fin) => {
            const selected = fin.key === finishKey;
            const dotColor = fin.key === 'CUSTOM' ? customHex : fin.swatch;
            return (
              <Pressable
                key={fin.key}
                onPress={() => {
                  setFinishKey(fin.key);
                  emitAll({ finishKey: fin.key });
                }}
                style={[styles.finishPill, selected && styles.finishPillActive]}
              >
                <View style={[styles.swatchDot, { backgroundColor: dotColor }]} />
                <Text style={[styles.finishLabel, selected && styles.finishLabelActive]}>
                  {fin.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {finishKey === 'CUSTOM' ? (
          <View style={styles.customHexRow}>
            {['#1F3A5F', '#2E5B44', '#7B2D26', '#4A4E5A', '#8C6D46'].map((presetHex) => (
              <Pressable
                key={presetHex}
                onPress={() => {
                  setCustomHex(presetHex);
                  emitAll({ customHex: presetHex });
                }}
                style={[styles.customColorDot, { backgroundColor: presetHex }, customHex === presetHex && styles.customColorDotActive]}
              />
            ))}
            <TextInput
              value={customHex}
              onChangeText={(txt) => {
                setCustomHex(txt);
                emitAll({ customHex: txt });
              }}
              placeholder="#2E4A62"
              maxLength={7}
              style={styles.hexInput}
            />
          </View>
        ) : null}
      </View>

      {/* Product-Aware Live Dimensions + Quantity */}
      <View style={styles.cfgSection}>
        <Text style={styles.cfgLabel}>Custom Dimensions & Quantity (Live 3D Scale)</Text>
        <View style={styles.dimsGrid}>
          {spec.dimMode === 'length_height' || spec.dimMode === 'l_w_h' || spec.dimMode === 'shed_l_w_h' ? (
            <DimensionStepper label="Length (ft)" value={lengthFt} unit="ft" onStep={(d) => adjustVal('l', d)} step={1} />
          ) : null}
          {spec.dimMode !== 'length_height' ? (
            <DimensionStepper
              label={spec.dimMode === 'shed_l_w_h' ? 'Span Width (ft)' : 'Width (ft)'}
              value={widthFt}
              unit="ft"
              onStep={(d) => adjustVal('w', d)}
              step={spec.dimMode === 'l_w_h' ? 0.5 : 1}
            />
          ) : null}
          <DimensionStepper
            label={spec.dimMode === 'shed_l_w_h' ? 'Roof Height (ft)' : 'Height (ft)'}
            value={heightFt}
            unit="ft"
            onStep={(d) => adjustVal('h', d)}
            step={0.5}
          />
          <DimensionStepper label="Thickness (mm)" value={thicknessMm} unit="mm" onStep={(d) => adjustVal('t', d)} step={0.2} />
          <DimensionStepper label="Quantity" value={quantity} unit="nos" onStep={(d) => adjustVal('q', d)} step={1} />
        </View>
      </View>
    </View>
  );
}

function DimensionStepper({ label, value, unit, onStep, step }) {
  return (
    <View style={styles.dimCard}>
      <Text style={styles.dimLabel}>{label}</Text>
      <View style={styles.dimControls}>
        <Pressable onPress={() => onStep(-step)} style={styles.dimBtn}>
          <Ionicons name="remove" size={14} color={COLORS.obsidian} />
        </Pressable>
        <Text style={styles.dimVal}>
          {value} {unit}
        </Text>
        <Pressable onPress={() => onStep(step)} style={styles.dimBtn}>
          <Ionicons name="add" size={14} color={COLORS.obsidian} />
        </Pressable>
      </View>
    </View>
  );
}

/**
 * Studio 3D Showcase Stage with category browsing & quick colour switching.
 */
export function Product3DStage({
  products = [],
  pickLocalized,
  onExploreProduct,
  selectedProductId,
  onSelectProduct,
}) {
  const { width } = useWindowDimensions();
  const { isDark, palette } = useAppTheme();
  const isWide = width >= 760;
  const isCompact = width < 380;

  const [activeIdx, setActiveIdx] = useState(0);
  const [finishKey, setFinishKey] = useState('MATTE_BLACK');
  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');

  useEffect(() => {
    if (!selectedProductId || !products?.length) return;
    const foundIdx = products.findIndex((p) => String(p.id) === String(selectedProductId));
    if (foundIdx >= 0) {
      setActiveIdx(foundIdx);
    }
  }, [selectedProductId, products]);

  useEffect(() => {
    if (activeIdx >= products.length && products.length > 0) {
      setActiveIdx(0);
    }
  }, [activeIdx, products.length]);

  const filteredPickerProducts = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return products
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => {
        if (!q) return true;
        const name = (item.name || '').toLowerCase();
        const cat = (item.category?.name || '').toLowerCase();
        const mats = (item.materials || []).map((m) => (m.code || '').toLowerCase()).join(' ');
        return name.includes(q) || cat.includes(q) || mats.includes(q);
      });
  }, [products, pickerSearch]);

  if (!products || products.length === 0) return null;

  const safeIdx = activeIdx % products.length;
  const product = products[safeIdx];
  const spec = resolveBlueprintSpec(product);
  const title = pickLocalized ? pickLocalized(product.name, product.nameKn) : product.name;
  const categoryName = pickLocalized
    ? pickLocalized(product.category?.name, product.category?.nameKn)
    : product.category?.name;

  const selectIndex = (idx) => {
    const normalized = (idx + products.length) % products.length;
    setActiveIdx(normalized);
    onSelectProduct?.(products[normalized]);
  };

  const stepIndex = (delta) => {
    selectIndex(safeIdx + delta);
  };

  return (
    <View
      style={[
        styles.stageCard,
        { backgroundColor: palette.stageCardBg, borderColor: palette.cardBorder },
        isCompact && { padding: 14, borderRadius: 24 },
      ]}
    >
      <View style={[styles.stageGrid, isWide && styles.stageGridWide]}>
        <View style={[styles.copyCol, isWide && { flex: 1 }]}>
          <View style={styles.stageTopMeta}>
            <Text style={[styles.studioEyebrow, { flex: 1 }]} numberOfLines={1}>
              3D STUDIO • {categoryName || 'CUSTOM'}
            </Text>
            <Pressable
              onPress={() => setPickerVisible(true)}
              style={({ pressed }) => [
                styles.pickerPill,
                isDark && { backgroundColor: 'rgba(255,255,255,0.12)', borderColor: 'rgba(255,255,255,0.18)' },
                pressed && { opacity: 0.8 },
              ]}
            >
              <Ionicons name="cube-outline" size={13} color={COLORS.bronze} />
              <Text style={[styles.pickerPillText, { color: palette.text }]}>
                All {products.length} 3D Models
              </Text>
              <Ionicons name="chevron-down" size={13} color={palette.textMuted} />
            </Pressable>
          </View>

          <Text
            style={[styles.stageHeadline, { color: palette.text }, isCompact && { fontSize: 22, lineHeight: 27 }]}
            numberOfLines={2}
          >
            {title}
          </Text>

          <Text style={[styles.stageDesc, { color: palette.textMuted }]} numberOfLines={2}>
            {product.dimensionGuidance || product.description || 'Custom engineered in Sira workshop to your exact measurements.'}
          </Text>

          <View style={styles.finishRow}>
            {COLOUR_FINISHES.slice(0, 5).map((fin) => {
              const selected = fin.key === finishKey;
              return (
                <Pressable
                  key={fin.key}
                  onPress={() => setFinishKey(fin.key)}
                  style={[styles.finishPill, selected && styles.finishPillActive]}
                >
                  <View style={[styles.swatchDot, { backgroundColor: fin.swatch }]} />
                  <Text style={[styles.finishLabel, selected && styles.finishLabelActive]}>
                    {fin.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.stageActions}>
            <Pressable
              onPress={() => onExploreProduct?.(product)}
              style={({ pressed }) => [styles.exploreBtn, pressed && { opacity: 0.86 }]}
            >
              <Text style={[styles.exploreText, { color: palette.text }]}>CONFIGURE IN 3D</Text>
              <Ionicons name="arrow-up-outline" size={14} color={palette.text} style={{ transform: [{ rotate: '45deg' }] }} />
            </Pressable>

            <View style={styles.pagerCluster}>
              <Pressable onPress={() => stepIndex(-1)} style={styles.pagerArrow}>
                <Ionicons name="arrow-back" size={15} color={COLORS.obsidian} />
              </Pressable>
              <Pressable onPress={() => setPickerVisible(true)} style={styles.pagerCounterBtn}>
                <Text style={[styles.pagerCounter, isDark && { color: palette.text }]}>
                  {String(safeIdx + 1).padStart(2, '0')} / {String(products.length).padStart(2, '0')}
                </Text>
              </Pressable>
              <Pressable onPress={() => stepIndex(1)} style={styles.pagerArrow}>
                <Ionicons name="arrow-forward" size={15} color={COLORS.obsidian} />
              </Pressable>
            </View>
          </View>
        </View>

        <View style={[styles.viewportCol, isWide && { flex: 1.15 }]}>
          <InteractiveMetal3DViewer
            blueprint={spec.blueprint}
            modelUrl={spec.modelUrl}
            categorySlug={product.category?.slug || 'ms-gates-grills-railings'}
            finishKey={finishKey}
            height={isWide ? 320 : isCompact ? 230 : 260}
          />
        </View>
      </View>

      <Modal
        visible={pickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerVisible(false)}
      >
        <Pressable style={styles.pickerBackdrop} onPress={() => setPickerVisible(false)}>
          <Pressable
            onPress={(e) => e.stopPropagation?.()}
            style={[
              styles.pickerModalCard,
              {
                backgroundColor: isDark ? '#1A1D24' : '#F8F7F3',
                borderColor: palette.cardBorder,
              },
            ]}
          >
            <View style={styles.pickerHeader}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.pickerTitle, { color: palette.text }]}>
                  All {products.length} 3D Models
                </Text>
                <Text style={[styles.pickerSub, { color: palette.textMuted }]}>
                  Select any item to load its live interactive 3D geometry
                </Text>
              </View>
              <Pressable
                onPress={() => setPickerVisible(false)}
                style={[styles.pickerCloseBtn, isDark && { backgroundColor: 'rgba(255,255,255,0.1)' }]}
              >
                <Ionicons name="close" size={18} color={palette.text} />
              </Pressable>
            </View>

            <View
              style={[
                styles.pickerSearchWrap,
                {
                  backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF',
                  borderColor: palette.cardBorder,
                },
              ]}
            >
              <Ionicons name="search-outline" size={16} color={palette.textMuted} />
              <TextInput
                value={pickerSearch}
                onChangeText={setPickerSearch}
                placeholder="Search 125 3D models (gate, bed, CNC, truss...)"
                placeholderTextColor={palette.textMuted}
                style={[styles.pickerSearchInput, { color: palette.text }]}
              />
              {pickerSearch ? (
                <Pressable onPress={() => setPickerSearch('')}>
                  <Ionicons name="close-circle" size={16} color={palette.textMuted} />
                </Pressable>
              ) : null}
            </View>

            <ScrollView style={styles.pickerList} contentContainerStyle={{ gap: 6, paddingBottom: 8 }}>
              {filteredPickerProducts.map(({ item, idx }) => {
                const isSelected = idx === safeIdx;
                const itemName = pickLocalized ? pickLocalized(item.name, item.nameKn) : item.name;
                const itemCat = pickLocalized
                  ? pickLocalized(item.category?.name, item.category?.nameKn)
                  : item.category?.name;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => {
                      selectIndex(idx);
                      setPickerVisible(false);
                    }}
                    style={({ pressed }) => [
                      styles.pickerRow,
                      {
                        backgroundColor: isSelected
                          ? isDark
                            ? 'rgba(200, 134, 71, 0.22)'
                            : 'rgba(200, 134, 71, 0.14)'
                          : isDark
                            ? 'rgba(255,255,255,0.04)'
                            : '#FFFFFF',
                        borderColor: isSelected ? COLORS.bronze : palette.cardBorder,
                      },
                      pressed && { opacity: 0.85 },
                    ]}
                  >
                    <View style={[styles.pickerIndexBadge, isSelected && { backgroundColor: COLORS.bronze }]}>
                      <Text style={[styles.pickerIndexText, isSelected && { color: '#FFFFFF' }]}>
                        {String(idx + 1).padStart(2, '0')}
                      </Text>
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={[styles.pickerItemName, { color: palette.text }]} numberOfLines={1}>
                        {itemName}
                      </Text>
                      <Text style={[styles.pickerItemCat, { color: palette.textMuted }]} numberOfLines={1}>
                        {itemCat || 'Custom'}
                        {item.materials?.length
                          ? ` • ${item.materials.map((m) => m.code).join(' / ')}`
                          : ''}
                      </Text>
                    </View>
                    {isSelected ? (
                      <Ionicons name="checkmark-circle" size={18} color={COLORS.bronze} />
                    ) : (
                      <Ionicons name="cube-outline" size={16} color={palette.textMuted} />
                    )}
                  </Pressable>
                );
              })}
              {filteredPickerProducts.length === 0 ? (
                <Text style={[styles.pickerEmpty, { color: palette.textMuted }]}>
                  No 3D models match &ldquo;{pickerSearch}&rdquo;.
                </Text>
              ) : null}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  stageCard: {
    borderRadius: 30,
    backgroundColor: '#ECEBE6',
    borderWidth: 1,
    borderColor: 'rgba(22, 24, 28, 0.08)',
    padding: 20,
    overflow: 'hidden',
    ...SHADOWS.floating,
  },
  stageGrid: {
    gap: 16,
  },
  stageGridWide: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
  },
  copyCol: {
    gap: 12,
    minWidth: 0,
  },
  stageTopMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  studioEyebrow: {
    color: COLORS.bronze,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
  stageHeadline: {
    color: COLORS.obsidian,
    fontSize: 27,
    lineHeight: 32,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  stageDesc: {
    color: COLORS.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
  finishRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  cfgSection: {
    gap: 6,
  },
  cfgLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  pillWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  choicePill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(22,24,28,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(22,24,28,0.08)',
  },
  choicePillActive: {
    backgroundColor: COLORS.obsidian,
    borderColor: COLORS.obsidian,
  },
  choiceText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '700',
  },
  choiceTextActive: {
    color: '#FFFFFF',
  },
  finishPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.68)',
    borderWidth: 1,
    borderColor: 'rgba(22,24,28,0.08)',
  },
  finishPillActive: {
    backgroundColor: COLORS.obsidian,
    borderColor: COLORS.obsidian,
  },
  swatchDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(22,24,28,0.2)',
  },
  finishLabel: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '700',
  },
  finishLabelActive: {
    color: '#FFFFFF',
  },
  customHexRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
    flexWrap: 'wrap',
  },
  customColorDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.8)',
  },
  customColorDotActive: {
    borderColor: COLORS.obsidian,
    transform: [{ scale: 1.12 }],
  },
  hexInput: {
    height: 30,
    minWidth: 88,
    paddingHorizontal: 10,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.86)',
    borderWidth: 1,
    borderColor: 'rgba(22,24,28,0.12)',
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.obsidian,
  },
  dimsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  dimCard: {
    flex: 1,
    minWidth: 112,
    backgroundColor: 'rgba(255,255,255,0.72)',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: 'rgba(22,24,28,0.08)',
    padding: 8,
    gap: 6,
  },
  dimLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '700',
  },
  dimControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  dimBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(22,24,28,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dimVal: {
    color: COLORS.obsidian,
    fontSize: 12,
    fontWeight: '800',
  },
  stageActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 4,
  },
  exploreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 2,
  },
  exploreText: {
    color: COLORS.obsidian,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  pagerCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pagerArrow: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderWidth: 1,
    borderColor: 'rgba(22,24,28,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.soft,
  },
  pagerCounter: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  viewportCol: {
    minWidth: 0,
  },
  viewerWrap: {
    position: 'relative',
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.52)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.75)',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  viewerFullscreen: {
    borderRadius: 20,
    backgroundColor: '#ECEBE6',
  },
  fullscreenBackdrop: {
    flex: 1,
    backgroundColor: '#16181C',
    padding: 16,
    justifyContent: 'center',
  },
  viewerGlow: {
    position: 'absolute',
    alignSelf: 'center',
    opacity: 0.85,
  },
  canvasHost: {
    width: '100%',
  },
  fallbackBox: {
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.sm,
  },
  fallbackHint: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
    textAlign: 'center',
  },
  viewerHudTop: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orbitBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.84)',
    borderWidth: 1,
    borderColor: 'rgba(22,24,28,0.08)',
  },
  orbitBadgeText: {
    color: COLORS.obsidian,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  viewerHudBottomRow: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
  },
  anglePresetBar: {
    flexDirection: 'row',
    gap: 4,
    flexWrap: 'wrap',
  },
  angleBtn: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.84)',
    borderWidth: 1,
    borderColor: 'rgba(22,24,28,0.08)',
  },
  angleBtnActive: {
    backgroundColor: COLORS.obsidian,
    borderColor: COLORS.obsidian,
  },
  angleBtnText: {
    color: COLORS.obsidian,
    fontSize: 10,
    fontWeight: '700',
  },
  angleBtnTextActive: {
    color: '#FFFFFF',
  },
  hudControlsGroup: {
    flexDirection: 'row',
    gap: 5,
    alignItems: 'center',
  },
  hudIconBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.88)',
    borderWidth: 1,
    borderColor: 'rgba(22,24,28,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.soft,
  },
  hudIconBtnActive: {
    backgroundColor: COLORS.obsidian,
    borderColor: COLORS.obsidian,
  },
  pickerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.78)',
    borderWidth: 1,
    borderColor: 'rgba(22,24,28,0.10)',
  },
  pickerPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  pagerCounterBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(12,14,18,0.58)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  pickerModalCard: {
    width: '100%',
    maxWidth: 540,
    maxHeight: '82%',
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    gap: 12,
    ...SHADOWS.floating,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  pickerTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  pickerSub: {
    fontSize: 12,
    marginTop: 2,
  },
  pickerCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(22,24,28,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerSearchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    height: 40,
    borderRadius: 14,
    borderWidth: 1,
  },
  pickerSearchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 6,
  },
  pickerList: {
    maxHeight: 420,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  pickerIndexBadge: {
    minWidth: 32,
    height: 28,
    paddingHorizontal: 6,
    borderRadius: 9,
    backgroundColor: 'rgba(22,24,28,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerIndexText: {
    color: COLORS.obsidian,
    fontSize: 11,
    fontWeight: '800',
  },
  pickerItemName: {
    fontSize: 13,
    fontWeight: '700',
  },
  pickerItemCat: {
    fontSize: 11,
    marginTop: 1,
  },
  pickerEmpty: {
    textAlign: 'center',
    paddingVertical: 20,
    fontSize: 13,
  },
});
