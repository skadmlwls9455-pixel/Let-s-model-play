/* tools/portraits3d.js — 100% 코드 기반 Three.js 주민 8명 × 4표정(32종) 3D 흉상 조각기 (v2 정밀 폴리싱)
 *
 * 규칙:
 *  - AI 생성형 이미지 0장 · Three.js 기하(LatheGeometry · ExtrudeGeometry · TubeGeometry · SphereGeometry) + 절차적 Canvas 텍스처만 사용
 *  - 비결정적 난수 금지 (결정적 LCG만 사용)
 *  - js/npc.js 명단(종족 · 몸색 · 머리 장식)과 100% 일치
 *  - 표정 4종: base(기본) · happy(기쁨) · shy(수줍음) · wow(깜짝)
 */
var PORTRAITS3D = (function () {
  'use strict';

  var TEX = {};
  function mkRand(seed) {
    var s = (seed >>> 0) || 1;
    return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }

  function makeTex(key, w, h, drawFn) {
    if (TEX[key]) return TEX[key];
    var cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    var g = cv.getContext('2d');
    drawFn(g, w, h);
    var t = new THREE.CanvasTexture(cv);
    if ('colorSpace' in t && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    else if ('encoding' in t && THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding;
    t.needsUpdate = true;
    TEX[key] = t;
    return t;
  }

  /* 따뜻하고 채도 깊은 도자기·클레이 셰이딩 (백화 현상 억제) */
  function matClay(hex, opts) {
    var o = opts || {};
    var rough = o.rough != null ? o.rough : 0.68;
    var metal = o.metal != null ? o.metal : 0.04;
    var p = {
      color: hex,
      shininess: Math.max(6, Math.round((1 - rough) * (1 - rough) * 82 + metal * 36)),
      specular: new THREE.Color(metal > 0.45 ? 0xf2d488 : (rough < 0.25 ? 0xcce2f2 : 0x3b2a20))
    };
    if (o.map) p.map = o.map;
    if (o.emissive != null) { p.emissive = o.emissive; p.emissiveIntensity = o.emissiveIntensity != null ? o.emissiveIntensity : 0.16; }
    if (o.doubleSide) p.side = THREE.DoubleSide;
    return new THREE.MeshPhongMaterial(p);
  }

  var INK_MAT = null;
  function getInkMat() {
    if (!INK_MAT) INK_MAT = new THREE.MeshBasicMaterial({ color: 0x26150d, side: THREE.BackSide });
    return INK_MAT;
  }

  function addRim(mesh, thickness) {
    if (!mesh || !mesh.geometry) return mesh;
    var geo = mesh.geometry.clone();
    if (geo.index) geo = geo.toNonIndexed();
    var pos = geo.attributes.position;
    if (pos) {
      geo.computeVertexNormals();
      var nrm = geo.attributes.normal;
      var acc = Object.create(null);
      var i, k, a, len;
      for (i = 0; i < pos.count; i++) {
        k = Math.round(pos.getX(i) * 1000) + ',' + Math.round(pos.getY(i) * 1000) + ',' + Math.round(pos.getZ(i) * 1000);
        a = acc[k];
        if (!a) acc[k] = [nrm.getX(i), nrm.getY(i), nrm.getZ(i)];
        else { a[0] += nrm.getX(i); a[1] += nrm.getY(i); a[2] += nrm.getZ(i); }
      }
      for (i = 0; i < pos.count; i++) {
        k = Math.round(pos.getX(i) * 1000) + ',' + Math.round(pos.getY(i) * 1000) + ',' + Math.round(pos.getZ(i) * 1000);
        a = acc[k];
        len = Math.hypot(a[0], a[1], a[2]) || 1;
        pos.setXYZ(i, pos.getX(i) + (a[0] / len) * thickness, pos.getY(i) + (a[1] / len) * thickness, pos.getZ(i) + (a[2] / len) * thickness);
      }
      pos.needsUpdate = true;
    }
    var rim = new THREE.Mesh(geo, getInkMat());
    rim.userData.sharedMat = true;
    mesh.add(rim);
    return mesh;
  }

  /* ── 절차적 캐릭터 무늬 텍스처 ── */
  function texCuttle() {
    return makeTex('p_cuttle2', 256, 256, function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#44a8a8'); gr.addColorStop(0.55, '#328c8e'); gr.addColorStop(1, '#226468');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(14, 48, 52, 0.46)';
      g.lineWidth = 10;
      for (var y = 26; y < h * 0.72; y += 26) {
        g.beginPath();
        for (var x = 0; x <= w; x += 16) {
          var yy = y + Math.sin(x * 0.06 + y * 0.1) * 6;
          if (x === 0) g.moveTo(x, yy); else g.lineTo(x, yy);
        }
        g.stroke();
      }
      g.strokeStyle = 'rgba(164, 228, 222, 0.28)';
      g.lineWidth = 4;
      for (var y2 = 38; y2 < h * 0.68; y2 += 26) {
        g.beginPath();
        for (var x2 = 0; x2 <= w; x2 += 16) {
          var yy2 = y2 + Math.sin(x2 * 0.06 + y2 * 0.1) * 6;
          if (x2 === 0) g.moveTo(x2, yy2); else g.lineTo(x2, yy2);
        }
        g.stroke();
      }
    });
  }

  function texNautilusShell() {
    return makeTex('p_naut2', 256, 256, function (g, w, h) {
      g.fillStyle = '#efe0c2'; g.fillRect(0, 0, w, h);
      for (var i = 0; i < 16; i++) {
        var x = i * (w / 16);
        g.fillStyle = (i % 2 === 0) ? '#9a684c' : '#f2e2c6';
        g.fillRect(x, 0, w / 16 - 2, h);
        g.fillStyle = 'rgba(72, 42, 24, 0.28)';
        g.fillRect(x, 0, 2, h);
      }
    });
  }

  function texDumboPebble() {
    return makeTex('p_dumbo2', 256, 256, function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#8ba0c0'); gr.addColorStop(0.55, '#7288aa'); gr.addColorStop(1, '#586c8e');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      var rnd = mkRand(307);
      for (var i = 0; i < 46; i++) {
        var x = rnd() * w, y = rnd() * h * 0.85, rx = 5 + rnd() * 11, ry = 4 + rnd() * 7;
        g.fillStyle = rnd() > 0.45 ? 'rgba(214, 226, 244, 0.30)' : 'rgba(46, 58, 82, 0.26)';
        g.beginPath(); g.ellipse(x, y, rx, ry, rnd() * Math.PI, 0, Math.PI * 2); g.fill();
      }
    });
  }

  function texHermitShell() {
    return makeTex('p_hermit2', 256, 256, function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#f2dcc2'); gr.addColorStop(1, '#d6b292');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (var y = 16; y < h; y += 30) {
        g.fillStyle = 'rgba(196, 76, 110, 0.72)';
        g.fillRect(0, y, w, 12);
        g.fillStyle = 'rgba(255, 242, 234, 0.45)';
        g.fillRect(0, y - 3, w, 3);
      }
    });
  }

  function texRope() {
    return makeTex('p_rope2', 128, 128, function (g, w, h) {
      g.fillStyle = '#c49658'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#6f4a22'; g.lineWidth = 6;
      for (var i = -w; i < w * 2; i += 14) {
        g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke();
      }
      g.strokeStyle = 'rgba(248, 228, 190, 0.42)'; g.lineWidth = 2.5;
      for (var j = -w + 5; j < w * 2; j += 14) {
        g.beginPath(); g.moveTo(j, 0); g.lineTo(j + h, h); g.stroke();
      }
    });
  }

  function texApron() {
    return makeTex('p_apron2', 128, 128, function (g, w, h) {
      g.fillStyle = '#805232'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(250, 234, 204, 0.65)'; g.lineWidth = 3.5;
      g.setLineDash([7, 5]);
      g.strokeRect(10, 10, w - 20, h - 20);
      g.setLineDash([]);
      /* 가슴 포켓 윤곽 */
      g.fillStyle = '#6b4226';
      g.fillRect(36, 44, 56, 46);
      g.strokeRect(38, 46, 52, 42);
    });
  }

  /* ── 공통 표정 레이어 ── */
  function buildEyePair(opts) {
    var g = new THREE.Group();
    var expr = opts.expr || 'base';
    var sep = opts.sep || 0.24;
    var y = opts.y || 0.05;
    var z = opts.z || 0.46;
    var sz = opts.sz || 0.088;
    var style = opts.style || 'bead';
    var mDark = matClay(0x180e10, { rough: 0.12 });
    var mWhite = new THREE.MeshBasicMaterial({ color: 0xffffff });
    var mGold = matClay(0xdfa22e, { rough: 0.36, emissive: 0x4e2e04, emissiveIntensity: 0.16 });
    var mCheek = matClay(opts.cheekCol || 0xeb6e6a, { rough: 0.68, emissive: 0x421010, emissiveIntensity: 0.14 });
    var bulbMat = opts.stalkBulbHex != null ? matClay(opts.stalkBulbHex, { rough: 0.58 }) : null;

    [-1, 1].forEach(function (dir) {
      var ex = dir * sep;
      var eg = new THREE.Group();
      eg.position.set(ex, y, z);

      /* 눈기둥 종족은 happy/shy에서도 둥근 눈망울 위에 표정선이 자연스럽게 얹히도록 받침 구 배치 */
      if (bulbMat && (expr === 'happy' || expr === 'shy')) {
        var bSph = new THREE.Mesh(new THREE.SphereGeometry(sz * 1.02, 12, 10), bulbMat);
        bSph.position.z = -sz * 0.28;
        addRim(bSph, 0.014);
        eg.add(bSph);
      }

      if (expr === 'happy') {
        var arc = new THREE.Mesh(new THREE.TorusGeometry(sz * 0.86, sz * 0.27, 8, 16, Math.PI), mDark);
        arc.position.set(0, -sz * 0.14, bulbMat ? sz * 0.68 : 0);
        eg.add(arc);
        [-sz * 0.86, sz * 0.86].forEach(function (cx) {
          var cap = new THREE.Mesh(new THREE.SphereGeometry(sz * 0.27, 8, 6), mDark);
          cap.position.set(cx, -sz * 0.14, bulbMat ? sz * 0.68 : 0);
          eg.add(cap);
        });
      } else if (expr === 'shy') {
        var zOff = bulbMat ? sz * 0.68 : 0;
        var sArc = new THREE.Mesh(new THREE.TorusGeometry(sz * 0.78, sz * 0.24, 8, 14, Math.PI * 0.85), mDark);
        sArc.rotation.z = Math.PI + (dir < 0 ? 0.26 : -0.06);
        sArc.position.set(0, sz * 0.08, zOff);
        eg.add(sArc);
        var shyDot = new THREE.Mesh(new THREE.SphereGeometry(sz * 0.34, 10, 8), mDark);
        shyDot.position.set(dir * -0.012, -0.01, zOff - 0.008);
        eg.add(shyDot);
      } else {
        var scale = (expr === 'wow') ? 1.22 : 1.0;
        if (style === 'amberW' || style === 'amberBar') {
          var iris = new THREE.Mesh(new THREE.SphereGeometry(sz * scale * 1.15, 16, 12), mGold);
          iris.scale.set(1.06, 0.98, 0.72);
          addRim(iris, 0.012);
          eg.add(iris);
          if (style === 'amberW') {
            var wPts = [
              new THREE.Vector3(-sz * 0.60, sz * 0.24, sz * 0.78),
              new THREE.Vector3(-sz * 0.28, -sz * 0.30, sz * 0.85),
              new THREE.Vector3(0, sz * 0.16, sz * 0.87),
              new THREE.Vector3(sz * 0.28, -sz * 0.30, sz * 0.85),
              new THREE.Vector3(sz * 0.60, sz * 0.24, sz * 0.78)
            ];
            eg.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wPts), 16, sz * 0.22, 6, false), mDark));
          } else {
            /* 선명하고 굵은 가로 막대 눈동자 */
            var bar = new THREE.Mesh(new THREE.BoxGeometry(sz * 1.32 * scale, sz * 0.44 * scale, sz * 0.36), mDark);
            bar.position.z = sz * 0.72;
            eg.add(bar);
          }
          var hi = new THREE.Mesh(new THREE.SphereGeometry(sz * 0.28 * scale, 8, 8), mWhite);
          hi.position.set(-sz * 0.34, sz * 0.36, sz * 0.90);
          eg.add(hi);
        } else {
          var rEye = style === 'dot' ? sz * 0.80 : sz;
          var ball = new THREE.Mesh(new THREE.SphereGeometry(rEye * scale, 14, 12), mDark);
          eg.add(ball);
          var h1 = new THREE.Mesh(new THREE.SphereGeometry(rEye * 0.34 * scale, 8, 8), mWhite);
          h1.position.set(-rEye * 0.28, rEye * 0.34, rEye * 0.82 * scale);
          eg.add(h1);
          if (expr === 'wow' || style === 'bead') {
            var h2 = new THREE.Mesh(new THREE.SphereGeometry(rEye * 0.17 * scale, 6, 6), mWhite);
            h2.position.set(rEye * 0.28, -rEye * 0.22, rEye * 0.84 * scale);
            eg.add(h2);
          }
        }
      }
      g.add(eg);

      if (!opts.noCheeks) {
        var chSc = expr === 'shy' ? 1.48 : expr === 'happy' ? 1.25 : 0.92;
        var ch = new THREE.Mesh(new THREE.SphereGeometry(0.064 * chSc, 10, 8), mCheek);
        ch.scale.set(1.32, 0.66, 0.42);
        ch.position.set(ex * 1.22, y - 0.115, z - 0.045);
        g.add(ch);
      }
    });

    if (!opts.noMouth) {
      var my = opts.mouthY != null ? opts.mouthY : (y - 0.11);
      var mz = opts.mouthZ != null ? opts.mouthZ : (z + 0.02);
      if (expr === 'wow') {
        var oMouth = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.017, 8, 16), mDark);
        oMouth.position.set(0, my, mz);
        g.add(oMouth);
      } else if (expr === 'happy') {
        var bigSm = new THREE.Mesh(new THREE.TorusGeometry(0.070, 0.019, 8, 16, Math.PI), mDark);
        bigSm.rotation.z = Math.PI;
        bigSm.position.set(0, my + 0.016, mz);
        g.add(bigSm);
      } else if (expr === 'shy') {
        var wSm = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.015, 8, 12, Math.PI), mDark);
        wSm.rotation.z = Math.PI;
        wSm.position.set(0, my, mz);
        g.add(wSm);
      } else {
        var sm = new THREE.Mesh(new THREE.TorusGeometry(0.050, 0.016, 8, 14, Math.PI), mDark);
        sm.rotation.z = Math.PI;
        sm.position.set(0, my + 0.005, mz);
        g.add(sm);
      }
    }
    return g;
  }

  function addExprAccents(root, expr) {
    if (expr === 'base') return;
    var mGold = matClay(0xf6c948, { rough: 0.22, metal: 0.55, emissive: 0x7c4a08, emissiveIntensity: 0.35 });
    var mCoral = matClay(0xf2827c, { rough: 0.42, emissive: 0x5c1c1a, emissiveIntensity: 0.26 });
    if (expr === 'happy') {
      function star4(r) {
        var s = new THREE.Shape();
        for (var i = 0; i < 8; i++) {
          var rad = (i % 2 === 0) ? r : r * 0.36;
          var a = i * Math.PI / 4;
          if (i === 0) s.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else s.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        s.closePath();
        var geo = new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 1 });
        geo.center();
        return new THREE.Mesh(geo, mGold);
      }
      var s1 = star4(0.13); s1.position.set(0.58, 0.48, 0.34); s1.rotation.z = 0.25; addRim(s1, 0.014); root.add(s1);
      var s2 = star4(0.085); s2.position.set(-0.60, 0.38, 0.30); s2.rotation.z = -0.3; addRim(s2, 0.012); root.add(s2);
    } else if (expr === 'wow') {
      [[-0.58, 0.50, 0.62], [0.58, 0.52, -0.58], [0.66, 0.28, -1.15]].forEach(function (p) {
        var ray = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.032, 0.17, 8), mGold);
        ray.position.set(p[0], p[1], 0.28);
        ray.rotation.z = p[2];
        addRim(ray, 0.012);
        root.add(ray);
      });
    } else if (expr === 'shy') {
      [[-0.56, 0.22, 0.048], [0.58, 0.32, 0.062]].forEach(function (p) {
        var orb = new THREE.Mesh(new THREE.SphereGeometry(p[2], 12, 10), mCoral);
        orb.position.set(p[0], p[1], 0.30);
        addRim(orb, 0.011);
        root.add(orb);
      });
    }
  }

  function applyPose(g, expr, baseRot) {
    var rx = baseRot[0], ry = baseRot[1], rz = baseRot[2];
    if (expr === 'happy') { rx -= 0.06; rz += 0.07; g.position.y += 0.04; }
    else if (expr === 'shy') { rx += 0.10; ry += 0.13; rz -= 0.10; g.position.y -= 0.03; }
    else if (expr === 'wow') { rx -= 0.08; g.position.y += 0.06; g.scale.multiplyScalar(1.03); }
    g.rotation.set(rx, ry, rz);
  }

  /* 1. 시침 (clothes · 갑오징어 · #3f9c9c · 베레모) */
  function buildCuttle(expr) {
    var g = new THREE.Group();
    var mBody = matClay(0xffffff, { map: texCuttle(), rough: 0.62 });
    var mTeal = matClay(0x368f90, { rough: 0.64 });
    var mFin = matClay(0x5eb2ae, { rough: 0.64 });
    var mBeret = matClay(0x393256, { rough: 0.80 });
    var mBrass = matClay(0xe8ba4e, { rough: 0.24, metal: 0.85 });

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.50, 26, 20), mBody);
    head.scale.set(1.06, 0.96, 0.92); head.position.set(0, -0.02, 0);
    addRim(head, 0.026); g.add(head);

    [-1, 1].forEach(function (dir) {
      var finCrv = new THREE.CatmullRomCurve3([
        new THREE.Vector3(dir * 0.44, 0.24, -0.08),
        new THREE.Vector3(dir * 0.62, 0.04, -0.02),
        new THREE.Vector3(dir * 0.58, -0.22, 0.04),
        new THREE.Vector3(dir * 0.38, -0.38, 0.02)
      ]);
      var fin = new THREE.Mesh(new THREE.TubeGeometry(finCrv, 14, 0.09, 8, false), mFin);
      fin.scale.set(1, 1, 0.55); addRim(fin, 0.018); g.add(fin);
    });

    [-0.22, -0.08, 0.08, 0.22].forEach(function (ax, idx) {
      var arm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.042, 0.28, 10), mTeal);
      arm.position.set(ax, -0.44, 0.20 + (idx === 1 || idx === 2 ? 0.06 : 0));
      arm.rotation.set(0.35, 0, ax * 0.6); addRim(arm, 0.016); g.add(arm);
    });

    var hatG = new THREE.Group();
    var beret = new THREE.Mesh(new THREE.SphereGeometry(0.46, 24, 16), mBeret);
    beret.scale.set(1.12, 0.42, 1.05); addRim(beret, 0.024); hatG.add(beret);
    var band = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.055, 8, 22), matClay(0x26203a, { rough: 0.82 }));
    band.rotation.x = Math.PI / 2; band.position.y = -0.10; hatG.add(band);
    var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.11, 8), mBeret);
    stem.position.set(0.02, 0.22, 0); stem.rotation.z = -0.18; hatG.add(stem);
    var pinHead = new THREE.Mesh(new THREE.SphereGeometry(0.054, 10, 8), mBrass);
    pinHead.position.set(0.32, 0.02, 0.28); hatG.add(pinHead);
    hatG.position.set(0.06, 0.44, -0.02); hatG.rotation.set(-0.08, 0.06, -0.22);
    g.add(hatG);

    g.add(buildEyePair({ expr: expr, sep: 0.23, y: 0.04, z: 0.42, sz: 0.095, style: 'amberW', mouthY: -0.15, mouthZ: 0.45 }));
    applyPose(g, expr, [0.06, -0.16, 0]);
    return g;
  }

  /* 2. 모아 (goods · 랍스터 · #cdb94a · 머리 위 연필) */
  function buildLobster(expr) {
    var g = new THREE.Group();
    var mBody = matClay(0xcab036, { rough: 0.62 });
    var mDark = matClay(0x9a801e, { rough: 0.66 });
    var mBelly = matClay(0xe8d47a, { rough: 0.68 });
    var mPen = matClay(0xebb022, { rough: 0.50 });
    var mPink = matClay(0xe27e84, { rough: 0.68 });
    var mWood = matClay(0xd4a468, { rough: 0.74 });
    var mLead = matClay(0x26201e, { rough: 0.4 });
    var mMetal = matClay(0xcac8be, { rough: 0.26, metal: 0.85 });

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.46, 24, 18), mBody);
    head.scale.set(0.98, 0.98, 0.94); head.position.set(0, -0.06, 0);
    addRim(head, 0.026); g.add(head);

    var chest = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 14), mBelly);
    chest.scale.set(0.92, 0.72, 0.55); chest.position.set(0, -0.34, 0.24);
    g.add(chest);

    [-1, 1].forEach(function (dir) {
      var stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.056, 0.20, 10), mDark);
      stalk.position.set(dir * 0.22, 0.22, 0.25); stalk.rotation.set(0.30, 0, dir * -0.18);
      addRim(stalk, 0.015); g.add(stalk);

      var antCrv = new THREE.CatmullRomCurve3([
        new THREE.Vector3(dir * 0.22, 0.16, 0.12),
        new THREE.Vector3(dir * 0.50, 0.42, -0.06),
        new THREE.Vector3(dir * 0.70, 0.54, -0.26)
      ]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(antCrv, 14, 0.024, 6, false), mDark));

      var clawG = new THREE.Group();
      var palm = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), mBody);
      palm.scale.set(0.86, 1.18, 0.72); addRim(palm, 0.02); clawG.add(palm);
      var thumb = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.22, 10), mDark);
      thumb.position.set(-dir * 0.12, 0.15, 0.05); thumb.rotation.z = dir * 0.56;
      addRim(thumb, 0.014); clawG.add(thumb);
      clawG.position.set(dir * 0.54, expr === 'happy' || expr === 'wow' ? -0.10 : -0.22, 0.26);
      clawG.rotation.set(0.18, dir * -0.26, dir * -0.24);
      g.add(clawG);
    });

    /* 머리 위에 깔끔하게 얹힌 노란 연필 (눈기둥과 안 겹치게 y=0.49) */
    var penG = new THREE.Group();
    var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.78, 6), mPen);
    shaft.rotation.z = Math.PI / 2; addRim(shaft, 0.018); penG.add(shaft);
    var fer = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.09, 10), mMetal);
    fer.rotation.z = Math.PI / 2; fer.position.x = -0.43; penG.add(fer);
    var era = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.09, 10), mPink);
    era.rotation.z = Math.PI / 2; era.position.x = -0.51; addRim(era, 0.014); penG.add(era);
    var tipW = new THREE.Mesh(new THREE.ConeGeometry(0.064, 0.18, 8), mWood);
    tipW.rotation.z = -Math.PI / 2; tipW.position.x = 0.48; penG.add(tipW);
    var tipL = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.07, 8), mLead);
    tipL.rotation.z = -Math.PI / 2; tipL.position.x = 0.56; penG.add(tipL);
    penG.position.set(0.04, 0.49, 0.02); penG.rotation.set(0.10, -0.16, -0.07);
    g.add(penG);

    g.add(buildEyePair({ expr: expr, sep: 0.24, y: 0.30, z: 0.34, sz: 0.088, style: 'bead', stalkBulbHex: 0xead478, noCheeks: true, mouthY: -0.04, mouthZ: 0.44 }));
    var mChk = matClay(0xe2724e, { rough: 0.65 });
    [-0.24, 0.24].forEach(function (cx) {
      var ch = new THREE.Mesh(new THREE.SphereGeometry(expr === 'shy' ? 0.082 : 0.058, 10, 8), mChk);
      ch.scale.set(1.25, 0.65, 0.4); ch.position.set(cx, 0.0, 0.41); g.add(ch);
    });

    applyPose(g, expr, [0.06, -0.14, 0]);
    return g;
  }

  /* 3. 느루 (cafe · 앵무조개 · #a67c62 · 바리스타 두건) */
  function buildNautilus(expr) {
    var g = new THREE.Group();
    var mShell = matClay(0xffffff, { map: texNautilusShell(), rough: 0.56 });
    var mHead = matClay(0x9e7054, { rough: 0.66 });
    var mHood = matClay(0x82573e, { rough: 0.68 });
    var mToque = matClay(0xf3e9d8, { rough: 0.76 });
    var mBand = matClay(0x63422e, { rough: 0.70 });

    var shell = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.23, 16, 26), mShell);
    shell.position.set(-0.06, 0.04, -0.22); shell.rotation.set(0.08, 0.42, 0.1);
    addRim(shell, 0.026); g.add(shell);

    var face = new THREE.Mesh(new THREE.SphereGeometry(0.41, 24, 18), mHead);
    face.scale.set(0.98, 0.94, 0.88); face.position.set(0.04, -0.06, 0.12);
    addRim(face, 0.024); g.add(face);

    for (var i = -3; i <= 3; i++) {
      var tx = 0.04 + i * 0.092;
      var t = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.028, 0.24, 8), mHood);
      t.position.set(tx, -0.44, 0.24 - Math.abs(i) * 0.03); t.rotation.set(0.24, 0, i * 0.09);
      addRim(t, 0.012); g.add(t);
    }

    var toqG = new THREE.Group();
    var band = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.32, 0.14, 18), mBand);
    toqG.add(band);
    var puffC = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12), mToque);
    puffC.position.set(0, 0.20, 0); addRim(puffC, 0.022); toqG.add(puffC);
    [[-0.20, 0.16, 0.04], [0.20, 0.16, 0.04], [0, 0.18, -0.14]].forEach(function (p) {
      var pf = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10), mToque);
      pf.position.set(p[0], p[1], p[2]); addRim(pf, 0.018); toqG.add(pf);
    });
    toqG.position.set(0.04, 0.36, 0.08); toqG.rotation.set(-0.08, -0.1, 0.06);
    g.add(toqG);

    g.add(buildEyePair({ expr: expr, sep: 0.20, y: -0.01, z: 0.46, sz: 0.074, style: 'dot', mouthY: -0.17, mouthZ: 0.48 }));
    applyPose(g, expr, [0.05, -0.18, 0]);
    return g;
  }

  /* 4. 토리 (sleep-1 · 오징어 · #9fb5a0 · 우편 모자) */
  function buildSquid(expr) {
    var g = new THREE.Group();
    var mBody = matClay(0x88aa8c, { rough: 0.64 });
    var mFin = matClay(0x6e9072, { rough: 0.66 });
    var mCap = matClay(0x36506c, { rough: 0.74 });
    var mBrim = matClay(0x24384e, { rough: 0.70 });
    var mBrass = matClay(0xefc052, { rough: 0.24, metal: 0.85 });

    var mPts = [
      new THREE.Vector2(0.0, -0.36), new THREE.Vector2(0.35, -0.30),
      new THREE.Vector2(0.43, -0.05), new THREE.Vector2(0.40, 0.24),
      new THREE.Vector2(0.31, 0.48), new THREE.Vector2(0.15, 0.62), new THREE.Vector2(0.0, 0.66)
    ];
    var mantle = new THREE.Mesh(new THREE.LatheGeometry(mPts, 24), mBody);
    mantle.position.set(0, -0.04, 0); addRim(mantle, 0.025); g.add(mantle);

    [-1, 1].forEach(function (dir) {
      var sh = new THREE.Shape();
      sh.moveTo(0, 0.20); sh.lineTo(dir * 0.28, 0.02); sh.lineTo(0, -0.18); sh.closePath();
      var fGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
      fGeo.center();
      var fin = new THREE.Mesh(fGeo, mFin);
      fin.position.set(dir * 0.37, 0.34, -0.06); fin.rotation.y = dir * -0.25;
      addRim(fin, 0.018); g.add(fin);
    });

    [-0.24, -0.09, 0.09, 0.24].forEach(function (ax) {
      var crv = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ax, -0.34, 0.08),
        new THREE.Vector3(ax * 1.25, -0.50, 0.16),
        new THREE.Vector3(ax * 1.45, -0.46, 0.24)
      ]);
      var arm = new THREE.Mesh(new THREE.TubeGeometry(crv, 10, 0.048, 8, false), mBody);
      addRim(arm, 0.014); g.add(arm);
    });

    var capG = new THREE.Group();
    var dome = new THREE.Mesh(new THREE.SphereGeometry(0.37, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), mCap);
    dome.scale.set(1.06, 0.92, 1.06); addRim(dome, 0.022); capG.add(dome);
    var brim = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.37, 0.045, 20, 1, false, -Math.PI * 0.45, Math.PI * 0.9), mBrim);
    brim.position.set(0, 0.01, 0.18); brim.rotation.x = 0.14; addRim(brim, 0.016); capG.add(brim);
    var badge = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.095, 0.032), mBrass);
    badge.position.set(0, 0.14, 0.35); capG.add(badge);
    capG.position.set(0, 0.28, 0.02); capG.rotation.set(-0.14, 0.05, 0.09);
    g.add(capG);

    g.add(buildEyePair({ expr: expr, sep: 0.19, y: -0.04, z: 0.39, sz: 0.092, style: 'bead', mouthY: -0.20, mouthZ: 0.41 }));
    applyPose(g, expr, [0.05, -0.14, 0]);
    return g;
  }

  /* 5. 소금 (sleep-2 · 게 · #c8b89a · 목공 앞치마) */
  function buildCrab(expr) {
    var g = new THREE.Group();
    var mBody = matClay(0xc2ac86, { rough: 0.64 });
    var mRim = matClay(0x9a845e, { rough: 0.68 });
    var mApron = matClay(0xffffff, { map: texApron(), rough: 0.80 });
    var mStrap = matClay(0x644024, { rough: 0.78 });
    var mBrass = matClay(0xe8ba4e, { rough: 0.24, metal: 0.85 });
    var mPeg = matClay(0xdab078, { rough: 0.70 });

    var shell = new THREE.Mesh(new THREE.SphereGeometry(0.50, 26, 18), mBody);
    shell.scale.set(1.22, 0.78, 0.86); shell.position.set(0, -0.02, 0);
    addRim(shell, 0.026); g.add(shell);

    for (var i = -2; i <= 2; i++) {
      var bump = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), mRim);
      bump.position.set(i * 0.14, 0.26 - Math.abs(i) * 0.03, 0.26 - Math.abs(i) * 0.04);
      g.add(bump);
    }

    /* 목공 앞치마 + 가슴 주머니 + 꽂아 둔 작은 나무 못/망치 */
    var bib = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.35, 0.10), mApron);
    bib.position.set(0, -0.34, 0.34); addRim(bib, 0.016); g.add(bib);
    var peg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.16, 8), mPeg);
    peg.position.set(0.07, -0.26, 0.40); peg.rotation.z = -0.22; addRim(peg, 0.01); g.add(peg);
    [-0.22, 0.22].forEach(function (sx) {
      var st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 8), mStrap);
      st.position.set(sx, -0.08, 0.36); st.rotation.x = -0.32; g.add(st);
      var rv = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), mBrass);
      rv.position.set(sx, -0.21, 0.40); g.add(rv);
    });

    [-1, 1].forEach(function (dir) {
      var stk = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.056, 0.22, 10), mRim);
      stk.position.set(dir * 0.24, 0.32, 0.20); stk.rotation.z = dir * -0.12;
      addRim(stk, 0.015); g.add(stk);

      var claw = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), mBody);
      claw.scale.set(0.95, 1.15, 0.78);
      claw.position.set(dir * 0.58, expr === 'happy' ? -0.14 : -0.26, 0.24);
      claw.rotation.z = dir * -0.28; addRim(claw, 0.02); g.add(claw);
    });

    g.add(buildEyePair({ expr: expr, sep: 0.26, y: 0.42, z: 0.26, sz: 0.086, style: 'bead', stalkBulbHex: 0xd4c09c, noCheeks: true, mouthY: -0.03, mouthZ: 0.44 }));
    var mChk = matClay(0xde8068, { rough: 0.65 });
    [-0.28, 0.28].forEach(function (cx) {
      var ch = new THREE.Mesh(new THREE.SphereGeometry(expr === 'shy' ? 0.078 : 0.054, 10, 8), mChk);
      ch.scale.set(1.3, 0.65, 0.4); ch.position.set(cx, 0.02, 0.41); g.add(ch);
    });

    applyPose(g, expr, [0.06, -0.12, 0]);
    return g;
  }

  /* 6. 몽돌 (sleep-3 · 덤보문어 · #8898b0 · 맨머리 + 귀 지느러미) */
  function buildDumbo(expr) {
    var g = new THREE.Group();
    var mBody = matClay(0xffffff, { map: texDumboPebble(), rough: 0.66 });
    var mEar = matClay(0x889cb8, { rough: 0.66 });
    var mSkirt = matClay(0x647692, { rough: 0.68 });

    var bellPts = [
      new THREE.Vector2(0.0, -0.40), new THREE.Vector2(0.56, -0.38),
      new THREE.Vector2(0.52, -0.14), new THREE.Vector2(0.49, 0.14),
      new THREE.Vector2(0.40, 0.40), new THREE.Vector2(0.22, 0.54), new THREE.Vector2(0.0, 0.58)
    ];
    var bell = new THREE.Mesh(new THREE.LatheGeometry(bellPts, 28), mBody);
    bell.position.set(0, -0.02, 0); addRim(bell, 0.026); g.add(bell);

    [-1, 1].forEach(function (dir) {
      var ear = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), mEar);
      ear.scale.set(1.32, 0.52, 0.72);
      var flap = expr === 'happy' ? 0.36 : expr === 'wow' ? 0.48 : expr === 'shy' ? -0.26 : 0.14;
      ear.position.set(dir * 0.54, 0.22 + flap * 0.14, -0.02);
      ear.rotation.set(0.08, dir * -0.15, dir * flap);
      addRim(ear, 0.022); g.add(ear);
    });

    for (var i = 0; i < 7; i++) {
      var a = (i / 7) * Math.PI * 2;
      var rf = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), mSkirt);
      rf.scale.set(1.1, 0.65, 0.9);
      rf.position.set(Math.cos(a) * 0.46, -0.40, Math.sin(a) * 0.42);
      g.add(rf);
    }

    g.add(buildEyePair({ expr: expr, sep: 0.26, y: 0.02, z: 0.45, sz: 0.080, style: 'dot', mouthY: -0.14, mouthZ: 0.48 }));
    applyPose(g, expr, [0.06, -0.12, 0]);
    return g;
  }

  /* 7. 뱃고동 (sleep-4 · 큰 문어 · #d0a0a0 · 밧줄 머리띠) */
  function buildOctopusBig(expr) {
    var g = new THREE.Group();
    var mBody = matClay(0xc88c8c, { rough: 0.62 });
    var mSuck = matClay(0xecd0c4, { rough: 0.68 });
    var mRope = matClay(0xffffff, { map: texRope(), rough: 0.84 });

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.49, 26, 20), mBody);
    head.scale.set(1.06, 0.96, 0.98); head.position.set(0, -0.04, 0.04);
    addRim(head, 0.028); g.add(head);

    var dome = new THREE.Mesh(new THREE.SphereGeometry(0.44, 22, 16), mBody);
    dome.scale.set(1.02, 1.12, 0.92); dome.position.set(-0.04, 0.30, -0.18);
    addRim(dome, 0.026); g.add(dome);

    for (var i = 0; i < 6; i++) {
      var a = (i - 2.5) * 0.48;
      var crv = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.sin(a) * 0.26, -0.34, Math.cos(a) * 0.24),
        new THREE.Vector3(Math.sin(a) * 0.48, -0.50, Math.cos(a) * 0.42),
        new THREE.Vector3(Math.sin(a) * 0.60, -0.40, Math.cos(a) * 0.50)
      ]);
      var leg = new THREE.Mesh(new THREE.TubeGeometry(crv, 12, 0.088, 8, false), mBody);
      addRim(leg, 0.018); g.add(leg);
      var sk = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), mSuck);
      sk.position.set(Math.sin(a) * 0.52, -0.48, Math.cos(a) * 0.46); g.add(sk);
    }

    var band = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.072, 10, 26), mRope);
    band.rotation.x = Math.PI / 2 - 0.16; band.position.set(0, 0.26, 0.02);
    addRim(band, 0.02); g.add(band);
    var knot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), mRope);
    knot.scale.set(1.15, 0.9, 0.9); knot.position.set(0.44, 0.24, 0.16);
    addRim(knot, 0.016); g.add(knot);
    var tail1 = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.22, 8), mRope);
    tail1.position.set(0.50, 0.10, 0.18); tail1.rotation.z = 0.28; g.add(tail1);

    g.add(buildEyePair({ expr: expr, sep: 0.22, y: 0.02, z: 0.46, sz: 0.095, style: 'amberBar', mouthY: -0.18, mouthZ: 0.48 }));
    applyPose(g, expr, [0.04, -0.15, 0]);
    return g;
  }

  /* 8. 소라 (stylist · 소라게 · #c75c7a · 머리 위 빗 셋) */
  function buildHermit(expr) {
    var g = new THREE.Group();
    var mBody = matClay(0xc45474, { rough: 0.62 });
    var mDark = matClay(0x943652, { rough: 0.66 });
    var mShell = matClay(0xffffff, { map: texHermitShell(), rough: 0.56 });
    var mPaint = matClay(0x46beb4, { rough: 0.28, emissive: 0x12423e, emissiveIntensity: 0.18 });

    /* 왼쪽 뒤로 늠름하게 솟아 보이는 분홍 띠 고깔 소라 껍데기 */
    var cone = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.98, 22), mShell);
    cone.position.set(-0.34, 0.16, -0.22);
    cone.rotation.set(-0.22, 0.12, 0.54);
    addRim(cone, 0.026); g.add(cone);

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 18), mBody);
    head.scale.set(1.0, 0.94, 0.92); head.position.set(0.08, -0.08, 0.10);
    addRim(head, 0.025); g.add(head);

    [-1, 1].forEach(function (dir) {
      var stk = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.24, 10), mDark);
      stk.position.set(0.08 + dir * 0.20, 0.24, 0.26); stk.rotation.set(0.24, 0, dir * -0.16);
      addRim(stk, 0.015); g.add(stk);
    });

    /* 짝짝이 집게 (오른쪽이 크고 끝에 청록 물감!) */
    var bigClaw = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 12), mBody);
    bigClaw.scale.set(0.95, 1.18, 0.80);
    bigClaw.position.set(-0.42, expr === 'happy' ? -0.14 : -0.26, 0.34);
    bigClaw.rotation.z = 0.28; addRim(bigClaw, 0.02); g.add(bigClaw);
    var dab = new THREE.Mesh(new THREE.SphereGeometry(0.092, 12, 10), mPaint);
    dab.position.set(-0.44, expr === 'happy' ? 0.04 : -0.08, 0.42); g.add(dab);

    var smClaw = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), mDark);
    smClaw.scale.set(0.9, 1.15, 0.78); smClaw.position.set(0.56, -0.28, 0.30);
    smClaw.rotation.z = -0.3; addRim(smClaw, 0.018); g.add(smClaw);

    /* 머리 위 스타일링 빗 셋 (크림 · 산호금 · 청록 부채꼴 왕관, 1.22x 강조!) */
    var combCols = [0xf6e2bc, 0xf0b248, 0x48b8b0];
    var combAngs = [-0.46, 0.02, 0.48];
    combCols.forEach(function (col, idx) {
      var cG = new THREE.Group();
      var mC = matClay(col, { rough: 0.42 });
      var back = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.075, 0.040), mC);
      back.position.y = 0.12; addRim(back, 0.013); cG.add(back);
      for (var t = -2; t <= 2; t++) {
        var tooth = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.14, 0.030), mC);
        tooth.position.set(t * 0.052, 0.02, 0); cG.add(tooth);
      }
      cG.position.set(0.08 + (idx - 1) * 0.16, 0.42 + (idx === 1 ? 0.06 : 0), 0.04);
      cG.rotation.z = -combAngs[idx];
      g.add(cG);
    });

    g.add(buildEyePair({ expr: expr, sep: 0.22, y: 0.34, z: 0.34, sz: 0.086, style: 'bead', stalkBulbHex: 0xd86e8c, noCheeks: true, mouthY: -0.06, mouthZ: 0.48 }));
    var mChk = matClay(0xf08496, { rough: 0.65 });
    [-0.18, 0.34].forEach(function (cx) {
      var ch = new THREE.Mesh(new THREE.SphereGeometry(expr === 'shy' ? 0.078 : 0.052, 10, 8), mChk);
      ch.scale.set(1.25, 0.65, 0.4); ch.position.set(cx, -0.02, 0.47); g.add(ch);
    });

    applyPose(g, expr, [0.05, -0.14, 0]);
    return g;
  }

  var BUILDERS = {
    clothes: buildCuttle,
    goods: buildLobster,
    cafe: buildNautilus,
    'sleep-1': buildSquid,
    'sleep-2': buildCrab,
    'sleep-3': buildDumbo,
    'sleep-4': buildOctopusBig,
    stylist: buildHermit
  };

  var EXPRS = ['base', 'happy', 'shy', 'wow'];

  function addStudioLights(sc) {
    sc.add(new THREE.HemisphereLight(0xdce8f4, 0x5c3c22, 0.56));
    var key = new THREE.DirectionalLight(0xffe2ba, 0.78);
    key.position.set(2.4, 3.2, 2.8);
    sc.add(key);
    var rim = new THREE.DirectionalLight(0xffc668, 0.58);
    rim.position.set(-2.6, 1.8, -2.2);
    sc.add(rim);
    var fill = new THREE.DirectionalLight(0x88b8d6, 0.24);
    fill.position.set(-2.0, -0.6, 2.2);
    sc.add(fill);
  }

  function bakeAll() {
    var SZ = 256;
    var ren = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
    ren.setPixelRatio(1);
    ren.setSize(SZ, SZ, false);
    if ('outputColorSpace' in ren && THREE.SRGBColorSpace) ren.outputColorSpace = THREE.SRGBColorSpace;
    else if ('outputEncoding' in ren && THREE.sRGBEncoding) ren.outputEncoding = THREE.sRGBEncoding;
    if (THREE.ACESFilmicToneMapping != null) {
      ren.toneMapping = THREE.ACESFilmicToneMapping;
      ren.toneMappingExposure = 0.78;
    }

    var sc = new THREE.Scene();
    addStudioLights(sc);
    var cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
    cam.position.set(0, 0.12, 3.36);
    cam.lookAt(0, 0.03, 0);

    var out = {};
    var ids = Object.keys(BUILDERS);
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i];
      out[id] = {};
      for (var j = 0; j < EXPRS.length; j++) {
        var ex = EXPRS[j];
        var root = new THREE.Group();
        root.add(BUILDERS[id](ex));
        addExprAccents(root, ex);
        sc.add(root);
        ren.setClearColor(0x000000, 0);
        ren.clear();
        ren.render(sc, cam);
        out[id][ex] = ren.domElement.toDataURL('image/png');
        sc.remove(root);
        root.traverse(function (o) {
          if (o.geometry) { try { o.geometry.dispose(); } catch (e) {} }
          if (o.material && !(o.userData && o.userData.sharedMat)) {
            var ms = Array.isArray(o.material) ? o.material : [o.material];
            ms.forEach(function (m) { try { m.dispose(); } catch (e) {} });
          }
        });
      }
    }
    ren.dispose();
    return out;
  }

  return { bakeAll: bakeAll, IDS: Object.keys(BUILDERS), EXPRS: EXPRS };
})();
