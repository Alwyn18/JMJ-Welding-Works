/**
 * Modular Parametric Three.js 3D Component Engine for J M J Welding Works.
 * Uses reusable primitives (frames, bars, CNC filigree, glass, furniture & truss members)
 * to render all 120 fabrication products dynamically with live W × H × Thickness scaling.
 */

export function resolveBlueprintSpec(product, fallbackCategorySlug = 'ms-gates-grills-railings') {
  const opts = product?.customizationOptions || {};
  const slug = String(product?.slug || '').toLowerCase();
  const cat = String(product?.category?.slug || fallbackCategorySlug || '').toLowerCase();

  let blueprint = opts.blueprint || '';
  if (!blueprint) {
    if (slug.includes('grill')) blueprint = 'grill-safety';
    else if (slug.includes('railing') && slug.includes('glass')) blueprint = 'ss-railing-glass';
    else if (slug.includes('railing') || slug.includes('stair')) blueprint = 'railing-stair';
    else if (slug.includes('shutter')) blueprint = 'shutter-rolling';
    else if (slug.includes('shed')) blueprint = 'shed-car-parking';
    else if (slug.includes('truss')) blueprint = 'truss-fink';
    else if (slug.includes('bunk')) blueprint = 'furn-bed-bunk';
    else if (slug.includes('bed')) blueprint = 'furn-bed-double';
    else if (slug.includes('cupboard') || slug.includes('cabinet')) blueprint = 'furn-cupboard-2d';
    else if (slug.includes('table')) blueprint = 'furn-table-dining';
    else if (slug.includes('cnc') || cat.includes('cnc')) blueprint = 'cnc-mandala';
    else if (slug.includes('door')) blueprint = 'door-ms-security';
    else if (slug.includes('window')) blueprint = 'window-ms-grill';
    else blueprint = 'gate-sliding';
  }

  let dimMode = 'width_height';
  let defaultL = 0;
  let defaultW = Number(opts.defaultW) || 10;
  let defaultH = Number(opts.defaultH) || 6;

  const bpLow = String(blueprint).toLowerCase();
  if (bpLow.startsWith('railing-') || bpLow.startsWith('ss-railing-')) {
    dimMode = 'length_height';
    defaultL = Number(opts.defaultW) || 12;
  } else if (bpLow.startsWith('furn-') || bpLow === 'ss-drying-stand') {
    dimMode = 'l_w_h';
    defaultL = Number(opts.defaultL) || Number(opts.defaultW) || 6.5;
    defaultW = Number(opts.defaultD) || (bpLow.includes('bed') ? 6 : 3.5);
  } else if (bpLow.startsWith('shed-') || bpLow.startsWith('truss-')) {
    dimMode = 'shed_l_w_h';
    defaultL = Number(opts.defaultL) || Number(opts.defaultW) || 16;
    defaultW = Number(opts.defaultD) || 12;
  }

  return {
    blueprint,
    modelUrl: typeof opts.modelUrl === 'string' && opts.modelUrl.trim() ? opts.modelUrl.trim() : null,
    dimMode,
    defaultL,
    defaultW,
    defaultH,
    defaultThicknessMm: Number(opts.thicknessMm) || 2.0,
    variations: Array.isArray(opts.variations) && opts.variations.length > 0 ? opts.variations : ['Standard Spec'],
  };
}

export function buildParametricModelMesh(THREE, config) {
  const {
    blueprint = 'gate-sliding',
    mat,
    accentMat,
    glassMat,
    widthScale = 1,
    heightScale = 1,
    lengthScale = 1,
    thicknessScale = 1,
    variationIdx = 0,
  } = config;

  const group = new THREE.Group();
  const T = Math.max(0.75, Math.min(1.6, thicknessScale));
  const ctx = createPrimitiveHelpers(THREE, group, mat, accentMat, glassMat, T, variationIdx);

  const bp = String(blueprint).toLowerCase();
  if (bp.startsWith('gate-') || bp.startsWith('ss-gate-')) {
    buildGateAssembly(ctx, bp);
  } else if (bp.startsWith('grill-') || bp.startsWith('ss-grill-') || bp.startsWith('railing-') || bp.startsWith('ss-railing-') || bp === 'ss-drying-stand') {
    buildGrillRailingAssembly(ctx, bp);
  } else if (bp.startsWith('cnc-')) {
    buildCncAssembly(ctx, bp);
  } else if (bp.startsWith('furn-')) {
    buildFurnitureAssembly(ctx, bp);
  } else if (bp.startsWith('door-') || bp.startsWith('ss-door-') || bp.startsWith('window-') || bp.startsWith('partition-') || bp === 'ss-partition') {
    buildDoorWindowPartitionAssembly(ctx, bp);
  } else if (bp.startsWith('truss-') || bp.startsWith('shed-')) {
    buildTrussShedAssembly(ctx, bp);
  } else if (bp.startsWith('shutter')) {
    buildShutterAssembly(ctx);
  } else {
    buildGateAssembly(ctx, 'gate-sliding');
  }

  // Live parametric width, height & length/depth scaling on root assembly
  group.scale.set(
    Math.max(0.65, Math.min(1.55, widthScale)),
    Math.max(0.65, Math.min(1.55, heightScale)),
    Math.max(0.65, Math.min(1.55, lengthScale))
  );
  return group;
}

function createPrimitiveHelpers(THREE, group, mat, accentMat, glassMat, T, variationIdx) {
  const box = (w, h, d, x, y, z, m = mat, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const cyl = (rTop, rBot, h, x, y, z, m = mat, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 20), m);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const torus = (r, tube, x, y, z, m = accentMat, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 14, 36), m);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    group.add(mesh);
    return mesh;
  };
  const strut = (x1, y1, z1, x2, y2, z2, r = 0.03 * T, m = mat) => {
    const start = new THREE.Vector3(x1, y1, z1);
    const end = new THREE.Vector3(x2, y2, z2);
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = dir.length();
    if (len < 0.001) return null;
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 12), m);
    mesh.position.copy(start).add(end).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  return { THREE, group, mat, accentMat, glassMat, T, variationIdx, box, cyl, torus, strut };
}

function buildGateAssembly(ctx, bp) {
  const { box, cyl, torus, strut, mat, accentMat, T, variationIdx } = ctx;
  const isSingle = bp.includes('single') || bp.includes('entrance');
  const isCollapsible = bp.includes('collapsible');
  const isSliding = bp.includes('sliding') || bp.includes('automatic') || bp.includes('slat') || bp === 'gate-modern' || bp === 'ss-gate-main';
  const isAuto = bp.includes('automatic');
  const isTraditional = bp.includes('traditional') || bp.includes('decorative');
  const isVertical = bp.includes('vertical') || isTraditional || bp.includes('swing');
  const isCnc = bp.includes('laser') || bp.includes('floral') || bp.includes('geometric');

  const W = isSingle ? 1.5 : 2.5;
  const half = W / 2;

  // Outer hinge/guide pillars
  box(0.14 * T, 1.95, 0.16 * T, -half, 0, 0, mat);
  box(0.14 * T, 1.95, 0.16 * T, half, 0, 0, mat);

  // Track rail & rollers or pivot hinges
  if (isSliding || isCollapsible) {
    box(W + 0.35, 0.08, 0.16, 0, -0.95, 0, accentMat);
    cyl(0.08, 0.08, 0.09, -half + 0.25, -0.86, 0, accentMat, Math.PI / 2);
    cyl(0.08, 0.08, 0.09, half - 0.25, -0.86, 0, accentMat, Math.PI / 2);
  }
  if (isAuto) {
    // Rack teeth bar + gate opener motor unit + beacon
    box(W, 0.05, 0.07, 0, -0.7, 0.09, accentMat);
    box(0.36, 0.34, 0.28, -half - 0.24, -0.75, 0.08, accentMat);
    cyl(0.04, 0.05, 0.1, -half - 0.24, -0.53, 0.08, mat);
  }

  // Gate perimeter rails
  box(W - 0.1, 0.1 * T, 0.11 * T, 0, 0.86, 0, mat);
  box(W - 0.1, 0.1 * T, 0.11 * T, 0, -0.78, 0, mat);
  if (!isSingle) {
    box(0.09 * T, 1.65, 0.11 * T, 0, 0.04, 0, mat);
  }

  if (isCollapsible) {
    box(W - 0.1, 0.08, 0.14, 0, 0.92, 0, accentMat);
    [-0.95, -0.48, 0, 0.48, 0.95].forEach((x) => {
      box(0.05 * T, 1.68, 0.07, x, 0.02, 0, mat);
    });
    for (let i = -2; i < 2; i++) {
      const x1 = i * 0.48;
      const x2 = (i + 1) * 0.48;
      strut(x1, -0.55, 0.03, x2, 0.1, 0.03, 0.022, accentMat);
      strut(x1, 0.1, 0.03, x2, -0.55, 0.03, 0.022, accentMat);
      strut(x1, 0.1, -0.03, x2, 0.75, -0.03, 0.022, accentMat);
      strut(x1, 0.75, -0.03, x2, 0.1, -0.03, 0.022, accentMat);
    }
    return;
  }

  if (isCnc) {
    // Embedded CNC filigree plates inside gate bays
    if (!isSingle) {
      box(half - 0.14, 1.5, 0.03, -half / 2, 0.04, 0, mat);
      box(half - 0.14, 1.5, 0.03, half / 2, 0.04, 0, mat);
      [-half / 2, half / 2].forEach((cx) => {
        torus(0.32, 0.025, cx, 0.15, 0.03, accentMat);
        if (bp.includes('geometric')) {
          box(0.42, 0.42, 0.04, cx, 0.15, 0.03, accentMat, 0, 0, Math.PI / 4);
        } else {
          torus(0.16, 0.02, cx, 0.15, 0.03, accentMat);
          strut(cx - 0.34, -0.35, 0.03, cx + 0.34, 0.55, 0.03, 0.02, accentMat);
          strut(cx + 0.34, -0.35, 0.03, cx - 0.34, 0.55, 0.03, 0.02, accentMat);
        }
      });
    }
  } else if (isVertical || variationIdx % 2 === 1) {
    const count = isSingle ? 6 : 10;
    const step = (W - 0.3) / (count + 1);
    for (let i = 1; i <= count; i++) {
      const px = -half + 0.15 + i * step;
      if (!isSingle && Math.abs(px) < 0.08) continue;
      cyl(0.028 * T, 0.028 * T, 1.62, px, 0.04, 0, mat);
      if (isTraditional) {
        cyl(0.005, 0.042, 0.14, px, 0.94, 0, accentMat);
      }
    }
    if (isTraditional) {
      torus(0.28, 0.024, -half / 2, 0.1, 0, accentMat);
      torus(0.28, 0.024, half / 2, 0.1, 0, accentMat);
    }
  } else {
    // Modern staggered slats
    [-0.54, -0.27, 0, 0.27, 0.54].forEach((y, idx) => {
      box(W - 0.16, 0.1 * T, 0.055 * T, 0, y, 0.015, idx === 2 ? accentMat : mat);
    });
  }

  // Handles
  if (isSingle) {
    cyl(0.035, 0.035, 0.34, half - 0.22, 0.04, 0.09, accentMat);
  } else {
    cyl(0.035, 0.035, 0.36, -0.14, 0.04, 0.09, accentMat);
    cyl(0.035, 0.035, 0.36, 0.14, 0.04, 0.09, accentMat);
  }
}

function buildGrillRailingAssembly(ctx, bp) {
  const { box, cyl, torus, strut, mat, accentMat, glassMat, T } = ctx;

  if (bp === 'ss-drying-stand') {
    // Foldable X-frame clothes drying stand
    strut(-0.85, -0.85, 0.45, 0.2, 0.2, 0.45, 0.035, mat);
    strut(0.85, -0.85, 0.45, -0.2, 0.2, 0.45, 0.035, mat);
    strut(-0.85, -0.85, -0.45, 0.2, 0.2, -0.45, 0.035, mat);
    strut(0.85, -0.85, -0.45, -0.2, 0.2, -0.45, 0.035, mat);
    box(1.5, 0.05, 0.95, 0, 0.22, 0, mat);
    box(0.85, 0.04, 0.95, -1.05, 0.4, 0, accentMat, 0, 0, -0.35);
    box(0.85, 0.04, 0.95, 1.05, 0.4, 0, accentMat, 0, 0, 0.35);
    [-0.36, -0.18, 0, 0.18, 0.36].forEach((z) => {
      cyl(0.016, 0.016, 1.44, 0, 0.25, z, accentMat, 0, 0, Math.PI / 2);
    });
    return;
  }

  if (bp.includes('grill')) {
    const depth = bp.includes('decorative') || bp.includes('balcony') ? 0.32 : 0.14;
    const w = bp.includes('balcony') ? 2.5 : bp.includes('ventilator') ? 1.5 : 2.1;
    const h = bp.includes('ventilator') ? 1.15 : 1.65;
    box(w, 0.11 * T, depth, 0, h / 2, 0, mat);
    box(w, 0.11 * T, depth, 0, -h / 2, 0, mat);
    box(0.11 * T, h + 0.1, depth, -w / 2, 0, 0, mat);
    box(0.11 * T, h + 0.1, depth, w / 2, 0, 0, mat);

    const bars = bp.includes('ventilator') ? 4 : 6;
    for (let i = 1; i < bars; i++) {
      const bx = -w / 2 + (w / bars) * i;
      cyl(0.03 * T, 0.03 * T, h, bx, 0, depth / 2 - 0.04, mat);
    }
    box(w - 0.1, 0.045, 0.06, 0, h * 0.2, depth / 2 - 0.03, accentMat);
    box(w - 0.1, 0.045, 0.06, 0, -h * 0.2, depth / 2 - 0.03, accentMat);
    if (bp.includes('decorative')) {
      for (let i = 0; i < 3; i++) {
        const cx = -0.6 + i * 0.6;
        torus(0.16, 0.022, cx, 0, depth / 2 - 0.02, accentMat);
      }
    }
    return;
  }

  // Railings (Staircase / Balcony / Glass / Handrail / Wall / Kitchen)
  const isStair = bp.includes('stair');
  const isGlass = bp.includes('glass');
  const isWall = bp.includes('wall') || bp.includes('kitchen');

  if (isWall) {
    cyl(0.045 * T, 0.045 * T, 2.3, 0, 0.1, 0.12, mat, 0, 0, Math.PI / 2);
    [-0.8, 0, 0.8].forEach((x) => {
      box(0.05, 0.05, 0.24, x, 0.06, 0, accentMat);
      cyl(0.09, 0.09, 0.04, x, 0.06, -0.12, accentMat, Math.PI / 2);
    });
    if (bp.includes('kitchen')) {
      box(2.1, 0.04, 0.36, 0, 0.35, 0.05, mat);
    }
    return;
  }

  const slope = isStair ? 0.36 : 0;
  cyl(0.052 * T, 0.052 * T, 2.5, 0, 0.44, 0, mat, 0, 0, -Math.PI / 2 + slope);
  box(2.45, 0.09, 0.08, 0, -0.45, 0, mat, 0, 0, slope);
  [-0.96, -0.32, 0.32, 0.96].forEach((x) => {
    const dy = x * Math.tan(slope);
    cyl(0.038 * T, 0.038 * T, 0.92, x, dy, 0, mat);
    cyl(0.068, 0.068, 0.05, x, dy - 0.46, 0, accentMat);
    if (bp.includes('decorative')) {
      torus(0.11, 0.02, x, dy, 0, accentMat);
    }
  });
  if (isGlass) {
    box(2.15, 0.65, 0.035, 0, 0, 0, glassMat, 0, 0, slope);
  } else {
    [-0.18, 0.02, 0.22].forEach((offset) => {
      cyl(0.022 * T, 0.022 * T, 2.35, 0, offset, 0, accentMat, 0, 0, -Math.PI / 2 + slope);
    });
  }
}

function buildCncAssembly(ctx, bp) {
  const { box, cyl, torus, strut, mat, accentMat, T } = ctx;

  if (bp.includes('nameplate') || bp.includes('numberplate') || bp.includes('logo') || bp.includes('letters')) {
    // Floating backlit 3D CNC signage plaque
    box(2.2, 1.05, 0.09, 0, 0, -0.05, mat);
    box(2.06, 0.92, 0.05, 0, 0, 0.03, accentMat);
    // Corner standoffs
    [[-0.95, 0.38], [0.95, 0.38], [-0.95, -0.38], [0.95, -0.38]].forEach(([x, y]) => {
      cyl(0.04, 0.04, 0.14, x, y, 0.04, mat, Math.PI / 2);
    });
    // Raised CNC emblem / cut letters block silhouettes
    if (bp.includes('logo')) {
      torus(0.24, 0.035, -0.45, 0, 0.08, mat);
      box(0.18, 0.42, 0.06, 0.1, 0, 0.08, mat);
      box(0.55, 0.12, 0.06, 0.42, 0.12, 0.08, mat);
      box(0.45, 0.12, 0.06, 0.38, -0.1, 0.08, mat);
    } else {
      [-0.6, -0.3, 0, 0.3, 0.6].forEach((x, idx) => {
        box(0.14, idx % 2 === 0 ? 0.38 : 0.32, 0.06, x, 0, 0.08, mat);
      });
    }
    return;
  }

  const isDivider = bp.includes('divider') || bp.includes('partition');
  const w = isDivider ? 1.85 : 2.25;
  const h = isDivider ? 2.1 : 1.75;

  // Rigid outer cassette frame
  box(w, 0.1 * T, 0.12, 0, h / 2, 0, mat);
  box(w, 0.1 * T, 0.12, 0, -h / 2, 0, mat);
  box(0.1 * T, h + 0.1, 0.12, -w / 2, 0, 0, mat);
  box(0.1 * T, h + 0.1, 0.12, w / 2, 0, 0, mat);
  box(w - 0.16, h - 0.16, 0.025, 0, 0, -0.02, mat);

  // CNC Cut Motif
  if (bp.includes('mandala') || bp.includes('wall-art')) {
    torus(0.62, 0.03, 0, 0, 0.03, accentMat);
    torus(0.38, 0.025, 0, 0, 0.04, accentMat);
    torus(0.16, 0.025, 0, 0, 0.05, mat);
    for (let a = 0; a < 8; a++) {
      const ang = (a * Math.PI) / 4;
      strut(0, 0, 0.04, Math.cos(ang) * 0.6, Math.sin(ang) * 0.6, 0.04, 0.02, accentMat);
    }
  } else if (bp.includes('islamic')) {
    box(0.9, 0.9, 0.04, 0, 0, 0.03, accentMat);
    box(0.9, 0.9, 0.04, 0, 0, 0.03, accentMat, 0, 0, Math.PI / 4);
    torus(0.28, 0.028, 0, 0, 0.05, mat);
  } else if (bp.includes('peacock')) {
    for (let i = -3; i <= 3; i++) {
      const ang = i * 0.24;
      strut(0, -0.48, 0.03, Math.sin(ang) * 0.95, -0.48 + Math.cos(ang) * 1.15, 0.03, 0.022, accentMat);
      torus(0.06, 0.018, Math.sin(ang) * 0.85, -0.48 + Math.cos(ang) * 1.0, 0.04, mat);
    }
  } else if (bp.includes('floral') || bp.includes('leaf') || bp.includes('traditional')) {
    cyl(0.03, 0.03, h - 0.28, 0, 0, 0.03, accentMat);
    [-0.45, 0, 0.45].forEach((y) => {
      box(0.46, 0.14, 0.04, -0.32, y + 0.12, 0.03, accentMat, 0, 0, 0.45);
      box(0.46, 0.14, 0.04, 0.32, y + 0.12, 0.03, accentMat, 0, 0, -0.45);
    });
    torus(0.28, 0.025, 0, 0.35, 0.04, accentMat);
  } else {
    // Geometric / Jali / Balcony / Window Screen
    for (let x = -0.7; x <= 0.71; x += 0.35) {
      strut(x, -h / 2 + 0.1, 0.03, x + 0.2, h / 2 - 0.1, 0.03, 0.02, accentMat);
      strut(x + 0.2, -h / 2 + 0.1, 0.03, x, h / 2 - 0.1, 0.03, 0.02, accentMat);
    }
  }
}

function buildFurnitureAssembly(ctx, bp) {
  const { box, cyl, strut, mat, accentMat, T } = ctx;

  if (bp.includes('bed')) {
    const isBunk = bp.includes('bunk');
    const isSingle = bp.includes('single') || isBunk || bp.includes('folding');
    const w = isSingle ? 1.45 : 1.95;
    const d = 2.25;

    if (isBunk) {
      // 4 tall posts + 2 stacked decks + guardrail + side ladder
      [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]].forEach(([x, z]) => {
        box(0.08 * T, 2.05, 0.08 * T, x, 0.1, z, mat);
      });
      box(w, 0.1, d, 0, -0.45, 0, mat);
      box(w, 0.1, d, 0, 0.58, 0, mat);
      box(w - 0.1, 0.12, d - 0.1, 0, -0.37, 0, accentMat);
      box(w - 0.1, 0.12, d - 0.1, 0, 0.66, 0, accentMat);
      box(0.05, 0.06, d - 0.6, w / 2, 0.92, -0.25, accentMat);
      // Ladder rungs
      box(0.05, 1.35, 0.05, w / 2 + 0.06, 0.08, 0.55, accentMat);
      box(0.05, 1.35, 0.05, w / 2 + 0.06, 0.08, 0.95, accentMat);
      [-0.3, 0.05, 0.4].forEach((y) => {
        cyl(0.02, 0.02, 0.4, w / 2 + 0.06, y, 0.75, mat, Math.PI / 2);
      });
      return;
    }

    // Standard / Folding / Designer MS Bed
    box(w, 0.12 * T, d, 0, -0.35, 0, mat);
    box(w - 0.12, 0.14, d - 0.12, 0, -0.24, 0, accentMat);
    [[-w / 2 + 0.05, -d / 2 + 0.05], [w / 2 - 0.05, -d / 2 + 0.05]].forEach(([x, z]) => {
      box(0.08 * T, 1.15, 0.08 * T, x, 0.02, z, mat);
    });
    [[-w / 2 + 0.05, d / 2 - 0.05], [w / 2 - 0.05, d / 2 - 0.05]].forEach(([x, z]) => {
      box(0.08 * T, 0.65, 0.08 * T, x, -0.5, z, mat);
    });
    // Headboard slats
    box(w, 0.09, 0.06, 0, 0.52, -d / 2 + 0.05, mat);
    [-w / 4, 0, w / 4].forEach((x) => {
      box(0.06, 0.65, 0.04, x, 0.18, -d / 2 + 0.05, accentMat);
    });
    if (bp.includes('folding')) {
      strut(-w / 2 + 0.1, -0.82, -0.4, w / 2 - 0.1, -0.38, -0.4, 0.025, accentMat);
      strut(w / 2 - 0.1, -0.82, -0.4, -w / 2 + 0.1, -0.38, -0.4, 0.025, accentMat);
    }
    return;
  }

  if (bp.includes('cupboard') || bp.includes('cabinet')) {
    const doors = bp.includes('3d') ? 3 : 2;
    const w = doors === 3 ? 2.15 : 1.55;
    const h = bp.includes('storage') ? 1.55 : 2.1;
    box(w, h, 0.85, 0, 0, 0, mat);
    const doorW = (w - 0.14) / doors;
    for (let i = 0; i < doors; i++) {
      const dx = -w / 2 + 0.07 + doorW / 2 + i * doorW;
      box(doorW - 0.04, h - 0.16, 0.05, dx, 0, 0.44, accentMat);
      box(0.04, 0.22, 0.07, dx + doorW * 0.3, 0.05, 0.48, mat);
    }
    return;
  }

  if (bp.includes('rack')) {
    const tiers = bp.includes('multi') ? 5 : 4;
    const w = 1.65;
    const h = bp.includes('shoe') ? 1.35 : 2.0;
    [[-w / 2, -0.45], [w / 2, -0.45], [-w / 2, 0.45], [w / 2, 0.45]].forEach(([x, z]) => {
      box(0.07 * T, h, 0.07 * T, x, 0, z, mat);
    });
    for (let i = 0; i < tiers; i++) {
      const y = -h / 2 + 0.16 + (i * (h - 0.24)) / (tiers - 1);
      box(w - 0.04, 0.05, 0.9, 0, y, 0, i % 2 === 0 ? accentMat : mat);
    }
    return;
  }

  if (bp.includes('chair') || bp.includes('bench')) {
    const w = bp.includes('bench') ? 2.15 : 1.05;
    box(w, 0.08, 0.85, 0, -0.1, 0, accentMat);
    [[-w / 2 + 0.06, -0.36], [w / 2 - 0.06, -0.36], [-w / 2 + 0.06, 0.36], [w / 2 - 0.06, 0.36]].forEach(([x, z]) => {
      box(0.07 * T, 0.72, 0.07 * T, x, -0.45, z, mat);
    });
    box(0.07 * T, 0.85, 0.07 * T, -w / 2 + 0.06, 0.32, -0.36, mat);
    box(0.07 * T, 0.85, 0.07 * T, w / 2 - 0.06, 0.32, -0.36, mat);
    box(w, 0.12, 0.06, 0, 0.65, -0.36, mat);
    box(w, 0.1, 0.05, 0, 0.36, -0.36, accentMat);
    return;
  }

  // Tables (Dining / Study / Computer / Centre)
  const w = bp.includes('dining') ? 2.2 : 1.75;
  const h = bp.includes('centre') ? 0.85 : 1.35;
  const d = bp.includes('centre') ? 1.1 : 1.25;
  box(w, 0.09, d, 0, h / 2 - 0.1, 0, accentMat);
  [[-w / 2 + 0.08, -d / 2 + 0.08], [w / 2 - 0.08, -d / 2 + 0.08], [-w / 2 + 0.08, d / 2 - 0.08], [w / 2 - 0.08, d / 2 - 0.08]].forEach(([x, z]) => {
    box(0.08 * T, h, 0.08 * T, x, -0.1, z, mat);
  });
  if (bp.includes('study') || bp.includes('computer')) {
    box(0.58, 0.55, d - 0.16, w / 2 - 0.34, h / 2 - 0.42, 0, mat);
  }
}

function buildDoorWindowPartitionAssembly(ctx, bp) {
  const { box, cyl, mat, accentMat, glassMat, T } = ctx;
  const isDouble = bp.includes('double') || bp.includes('folding');
  const isWide = isDouble || bp.includes('partition') || bp.includes('divider');
  const w = bp.includes('window') ? 1.75 : isWide ? 2.25 : 1.45;
  const h = bp.includes('window') ? (bp.includes('ventilator') ? 1.15 : 1.55) : 2.15;

  // Frame
  box(w, 0.11 * T, 0.16, 0, h / 2, 0, mat);
  box(0.11 * T, h + 0.1, 0.16, -w / 2, 0, 0, mat);
  box(0.11 * T, h + 0.1, 0.16, w / 2, 0, 0, mat);
  if (bp.includes('window') || bp.includes('frame-custom')) {
    box(w, 0.11 * T, 0.16, 0, -h / 2, 0, mat);
  }

  if (bp === 'door-frame-custom') {
    // Pure stepped chaukhat frame with wall lugs
    [-0.7, 0, 0.7].forEach((y) => {
      box(0.24, 0.05, 0.08, -w / 2 - 0.12, y, 0, accentMat);
      box(0.24, 0.05, 0.08, w / 2 + 0.12, y, 0, accentMat);
    });
    return;
  }

  if (bp.includes('glass') || bp.includes('partition')) {
    box(w - 0.14, h - 0.14, 0.03, 0, 0, 0, glassMat);
    [-h * 0.18, h * 0.18].forEach((y) => box(w - 0.1, 0.06, 0.06, 0, y, 0, mat));
    if (isWide) box(0.06, h - 0.1, 0.06, 0, 0, 0, mat);
    if (bp.includes('sliding')) {
      box(w + 0.7, 0.08, 0.14, 0.25, h / 2 + 0.1, 0.08, accentMat);
    }
    return;
  }

  if (bp.includes('safety') || bp.includes('grill') || bp.includes('ventilator')) {
    const count = 4;
    for (let i = 1; i <= count; i++) {
      const px = -w / 2 + (w / (count + 1)) * i;
      cyl(0.026 * T, 0.026 * T, h - 0.12, px, 0, 0, accentMat);
    }
    if (bp.includes('ventilator')) {
      [-0.25, 0, 0.25].forEach((y) => box(w - 0.16, 0.04, 0.12, 0, y, 0, accentMat, 0.35));
    }
    return;
  }

  // Solid / Armor / Designer Door Leaf
  if (isDouble) {
    box(w / 2 - 0.1, h - 0.12, 0.07, -w / 4, 0, 0, mat);
    box(w / 2 - 0.1, h - 0.12, 0.07, w / 4, 0, 0, mat);
    cyl(0.03, 0.03, 0.35, -0.1, 0, 0.08, accentMat);
    cyl(0.03, 0.03, 0.35, 0.1, 0, 0.08, accentMat);
  } else {
    box(w - 0.14, h - 0.12, 0.08, 0, 0, 0, mat);
    [-0.32, 0, 0.32].forEach((x) => box(0.05, h - 0.45, 0.1, x, 0, 0.01, accentMat));
    cyl(0.03, 0.03, 0.38, w / 2 - 0.24, 0, 0.08, accentMat);
  }
}

function buildTrussShedAssembly(ctx, bp) {
  const { box, cyl, strut, mat, accentMat, T } = ctx;
  const isTrussOnly = bp.startsWith('truss-');
  const isMono = bp.includes('monopitch') || bp.includes('balcony') || bp.includes('bike');
  const isCar = bp.includes('car-parking');

  if (isCar) {
    // Cantilever sleek curved car parking canopy
    [-0.9, 0.9].forEach((x) => {
      box(0.13 * T, 1.75, 0.13 * T, x, -0.15, -0.65, mat);
      strut(x, 0.45, -0.65, x, 0.85, 0.65, 0.055 * T, mat);
      strut(x, -0.15, -0.65, x, 0.62, 0.05, 0.04, accentMat);
    });
    box(2.6, 0.08, 1.65, 0, 0.68, 0.05, accentMat, 0.22);
    return;
  }

  if (isTrussOnly) {
    // Pure structural roof truss showcase
    if (isMono) {
      box(2.5, 0.09 * T, 0.1, 0, -0.25, 0, mat);
      strut(-1.25, -0.25, 0, 1.25, 0.65, 0, 0.045 * T, accentMat);
      [-0.4, 0.4, 1.18].forEach((x) => {
        const yTop = -0.25 + ((x + 1.25) / 2.5) * 0.9;
        strut(x, -0.25, 0, x, yTop, 0, 0.028 * T, mat);
      });
      strut(-1.25, -0.25, 0, -0.4, 0.05, 0, 0.025, accentMat);
      strut(-0.4, -0.25, 0, 0.4, 0.34, 0, 0.025, accentMat);
      strut(0.4, -0.25, 0, 1.18, 0.62, 0, 0.025, accentMat);
    } else {
      // Double-pitched / Fink truss front + rear + purlins
      [-0.55, 0.55].forEach((z) => {
        const useCyl = bp.includes('tubular');
        if (useCyl) {
          cyl(0.045 * T, 0.045 * T, 2.6, 0, -0.15, z, mat, 0, 0, Math.PI / 2);
        } else {
          box(2.6, 0.08 * T, 0.08 * T, 0, -0.15, z, mat);
        }
        strut(-1.3, -0.15, z, 0, 0.75, z, 0.042 * T, accentMat);
        strut(1.3, -0.15, z, 0, 0.75, z, 0.042 * T, accentMat);
        strut(0, -0.15, z, 0, 0.75, z, 0.032 * T, mat);
        // Fink W-webbing diagonals
        strut(-0.65, -0.15, z, -0.65, 0.3, z, 0.026 * T, accentMat);
        strut(0.65, -0.15, z, 0.65, 0.3, z, 0.026 * T, accentMat);
        strut(0, -0.15, z, -0.65, 0.3, z, 0.024 * T, mat);
        strut(0, -0.15, z, 0.65, 0.3, z, 0.024 * T, mat);
      });
      // Connecting Purlin beams
      [-0.85, -0.4, 0, 0.4, 0.85].forEach((x) => {
        const y = 0.75 - Math.abs(x) * (0.9 / 1.3);
        box(0.06, 0.06, 1.35, x, y + 0.04, 0, accentMat);
      });
    }
    return;
  }

  // Full Shed (Columns + Truss + Ribbed Roofing Sheet)
  [[-1.1, -0.75], [1.1, -0.75], [-1.1, 0.75], [1.1, 0.75]].forEach(([x, z]) => {
    box(0.11 * T, 1.48, 0.11 * T, x, -0.25, z, mat);
  });
  if (isMono) {
    box(2.45, 0.08, 1.78, 0, 0.56, 0, accentMat, 0, 0, 0.18);
  } else {
    box(1.45, 0.07, 1.82, -0.62, 0.68, 0, accentMat, 0, 0, 0.34);
    box(1.45, 0.07, 1.82, 0.62, 0.68, 0, accentMat, 0, 0, -0.34);
    box(2.3, 0.07, 0.07, 0, 0.44, 0.75, mat);
    box(2.3, 0.07, 0.07, 0, 0.44, -0.75, mat);
  }
}

function buildShutterAssembly(ctx) {
  const { box, cyl, mat, accentMat, T } = ctx;
  cyl(0.28, 0.28, 2.2, 0, 0.92, 0.04, mat, 0, 0, Math.PI / 2);
  box(2.3, 0.48, 0.44, 0, 0.92, 0, accentMat);
  box(0.12 * T, 1.9, 0.16, -1.08, -0.05, 0, mat);
  box(0.12 * T, 1.9, 0.16, 1.08, -0.05, 0, mat);
  [-0.65, -0.42, -0.19, 0.04, 0.27, 0.5].forEach((y, idx) => {
    box(2.04, 0.18, 0.07, 0, y, 0.02, idx === 2 ? accentMat : mat);
  });
  box(2.08, 0.12, 0.12, 0, -0.88, 0.02, accentMat);
}
