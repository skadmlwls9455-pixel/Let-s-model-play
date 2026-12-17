/* tools/portraits3d.js — 100% 코드 기반 Three.js 주민 8명 × 4표정(32종) 3D 흉상 조각기 (v3 정밀 조각)
 *
 * 규칙:
 *  - AI 생성형 이미지 0장 · Three.js 파라메트릭 곡면 · Lathe · Extrude · Tapered Tube + 절차적 Canvas 텍스처만 사용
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

  /* 부드럽고 따뜻한 닌텐도 아미보·클레이 피규어 재질 */
  function matClay(hex, opts) {
    var o = opts || {};
    var rough = o.rough != null ? o.rough : 0.60;
    var metal = o.metal != null ? o.metal : 0.04;
    var p = {
      color: hex,
      shininess: Math.max(10, Math.round((1 - rough) * (1 - rough) * 90 + metal * 36)),
      specular: new THREE.Color(o.specular != null ? o.specular : (metal > 0.45 ? 0xf5d688 : (rough < 0.25 ? 0xd8eefc : 0x523e32)))
    };
    if (o.map) p.map = o.map;
    if (o.emissive != null) { p.emissive = o.emissive; p.emissiveIntensity = o.emissiveIntensity != null ? o.emissiveIntensity : 0.16; }
    if (o.doubleSide) p.side = THREE.DoubleSide;
    return new THREE.MeshPhongMaterial(p);
  }

  /* 캐릭터 색조에 맞춘 부드러운 색조 윤곽선 (두꺼운 검은 외곽선 제거) */
  var INK_CACHE = {};
  function getInkMat(col) {
    var c = col != null ? col : 0x3b2216;
    if (!INK_CACHE[c]) INK_CACHE[c] = new THREE.MeshBasicMaterial({ color: c, side: THREE.BackSide });
    return INK_CACHE[c];
  }

  function addRim(mesh, thickness, col) {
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
        k = Math.round(pos.getX(i) * 500) + ',' + Math.round(pos.getY(i) * 500) + ',' + Math.round(pos.getZ(i) * 500);
        a = acc[k];
        if (!a) acc[k] = [nrm.getX(i), nrm.getY(i), nrm.getZ(i)];
        else { a[0] += nrm.getX(i); a[1] += nrm.getY(i); a[2] += nrm.getZ(i); }
      }
      var t = (thickness || 0.018) * 0.66;
      for (i = 0; i < pos.count; i++) {
        k = Math.round(pos.getX(i) * 500) + ',' + Math.round(pos.getY(i) * 500) + ',' + Math.round(pos.getZ(i) * 500);
        a = acc[k];
        len = Math.hypot(a[0], a[1], a[2]) || 1;
        pos.setXYZ(i, pos.getX(i) + (a[0] / len) * t, pos.getY(i) + (a[1] / len) * t, pos.getZ(i) + (a[2] / len) * t);
      }
      pos.needsUpdate = true;
    }
    var rim = new THREE.Mesh(geo, getInkMat(col));
    rim.userData.sharedMat = true;
    mesh.add(rim);
    return mesh;
  }

  function roundedRectShape(w, h, r) {
    var s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    var rr = Math.min(r, w * 0.48, h * 0.48);
    s.moveTo(x + rr, y);
    s.lineTo(x + w - rr, y); s.quadraticCurveTo(x + w, y, x + w, y + rr);
    s.lineTo(x + w, y + h - rr); s.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    s.lineTo(x + rr, y + h); s.quadraticCurveTo(x, y + h, x, y + h - rr);
    s.lineTo(x, y + rr); s.quadraticCurveTo(x, y, x + rr, y);
    return s;
  }

  function makeRoundedBlock(w, h, d, r, mat, seg) {
    var g = new THREE.ExtrudeGeometry(roundedRectShape(w, h, r), {
      depth: d, curveSegments: 10, bevelEnabled: true,
      bevelThickness: r * 0.48, bevelSize: r * 0.44, bevelSegments: Math.max(3, seg || 4)
    });
    g.center();
    g.computeBoundingBox();
    var bb = g.boundingBox, sx = Math.max(1e-4, bb.max.x - bb.min.x), sy = Math.max(1e-4, bb.max.y - bb.min.y);
    var pa = g.attributes.position, uvs = new Float32Array(pa.count * 2);
    for (var i = 0; i < pa.count; i++) {
      uvs[i * 2] = (pa.getX(i) - bb.min.x) / sx;
      uvs[i * 2 + 1] = (pa.getY(i) - bb.min.y) / sy;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    return new THREE.Mesh(g, mat);
  }

  /* 굵기가 부드럽게 가늘어지고 양끝이 둥글게 닫힌 유기적 3D 튜브 (촉수 · 지느러미 · 끈) */
  function makeTaperedTube(curve, tubSegs, radSegs, rStart, rEnd, mat) {
    var frames = curve.computeFrenetFrames(tubSegs, false);
    var pos = [], idx = [];
    var P = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), V = new THREE.Vector3();
    var capSteps = 4;
    var rings = tubSegs + 1;
    var ringCols = radSegs + 1;
    var totalRings = capSteps + rings + capSteps;
    function pushRing(center, norm, binorm, tang, rad, tangOff) {
      for (var j = 0; j <= radSegs; j++) {
        var phi = (j / radSegs) * Math.PI * 2;
        V.copy(center)
          .addScaledVector(norm, Math.cos(phi) * rad)
          .addScaledVector(binorm, Math.sin(phi) * rad)
          .addScaledVector(tang, tangOff);
        pos.push(V.x, V.y, V.z);
      }
    }
    var p0 = curve.getPointAt(0);
    for (var cs = capSteps; cs >= 1; cs--) {
      var ang0 = (cs / capSteps) * (Math.PI * 0.5);
      pushRing(p0, frames.normals[0], frames.binormals[0], frames.tangents[0], rStart * Math.cos(ang0), -rStart * Math.sin(ang0));
    }
    for (var i = 0; i <= tubSegs; i++) {
      var u = i / tubSegs;
      var rad = rStart + (rEnd - rStart) * (u * u * (3 - 2 * u));
      curve.getPointAt(u, P);
      N.copy(frames.normals[i]); B.copy(frames.binormals[i]);
      pushRing(P, N, B, frames.tangents[i], rad, 0);
    }
    var p1 = curve.getPointAt(1);
    for (var ce = 1; ce <= capSteps; ce++) {
      var ang1 = (ce / capSteps) * (Math.PI * 0.5);
      pushRing(p1, frames.normals[tubSegs], frames.binormals[tubSegs], frames.tangents[tubSegs], rEnd * Math.cos(ang1), rEnd * Math.sin(ang1));
    }
    for (var r = 0; r < totalRings - 1; r++) {
      for (var c = 0; c < radSegs; c++) {
        var a = r * ringCols + c, b = (r + 1) * ringCols + c;
        var c2 = (r + 1) * ringCols + (c + 1), d2 = r * ringCols + (c + 1);
        idx.push(a, d2, b, b, d2, c2);
      }
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, mat);
  }

  /* 둥글고 귀여운 조각 집게발 (랍스터 · 게 · 소라게 공용 — 뾰족 원뿔 붙인 느낌 제거!) */
  function makeSculptedClaw(mMain, mThumb, inkCol, dir, scale) {
    var g = new THREE.Group();
    var sh = new THREE.Shape();
    sh.moveTo(0, -0.18);
    sh.bezierCurveTo(0.14, -0.17, 0.21, -0.02, 0.16, 0.16);
    sh.quadraticCurveTo(0.12, 0.25, 0.04, 0.22);
    sh.quadraticCurveTo(-0.02, 0.16, -0.01, 0.04);
    sh.quadraticCurveTo(-0.08, 0.14, -0.14, 0.16);
    sh.quadraticCurveTo(-0.20, 0.14, -0.18, 0.02);
    sh.bezierCurveTo(-0.16, -0.12, -0.08, -0.18, 0, -0.18);
    var geo = new THREE.ExtrudeGeometry(sh, { depth: 0.08, curveSegments: 14, bevelEnabled: true, bevelThickness: 0.065, bevelSize: 0.045, bevelSegments: 5 });
    geo.center();
    var mesh = new THREE.Mesh(geo, mMain);
    if (dir < 0) mesh.scale.x = -1;
    addRim(mesh, 0.016, inkCol);
    g.add(mesh);
    if (scale) g.scale.setScalar(scale);
    return g;
  }

  /* ── 절차적 캐릭터 무늬 텍스처 (은은하고 깨끗한 파스텔 수공예 톤) ── */
  function texCuttle() {
    return makeTex('p3_cuttle', 256, 256, function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#58b8b6'); gr.addColorStop(0.55, '#429e9e'); gr.addColorStop(1, '#2f7c80');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      /* 눈 영역을 방해하지 않도록 부드럽고 옅은 갑오징어 물결 무늬 */
      g.strokeStyle = 'rgba(22, 68, 72, 0.24)'; g.lineWidth = 8; g.lineCap = 'round';
      for (var y = 26; y < h * 0.64; y += 30) {
        g.beginPath();
        for (var x = 0; x <= w; x += 16) {
          var yy = y + Math.sin(x * 0.055 + y * 0.08) * 5;
          if (x === 0) g.moveTo(x, yy); else g.lineTo(x, yy);
        }
        g.stroke();
      }
      g.strokeStyle = 'rgba(196, 242, 236, 0.24)'; g.lineWidth = 4;
      for (var y2 = 40; y2 < h * 0.62; y2 += 30) {
        g.beginPath();
        for (var x2 = 0; x2 <= w; x2 += 16) {
          var yy2 = y2 + Math.sin(x2 * 0.055 + y2 * 0.08) * 5;
          if (x2 === 0) g.moveTo(x2, yy2); else g.lineTo(x2, yy2);
        }
        g.stroke();
      }
    });
  }

  function texNautilusShell() {
    return makeTex('p3_naut', 256, 256, function (g, w, h) {
      g.fillStyle = '#f8ecd6'; g.fillRect(0, 0, w, h);
      for (var i = 0; i < 14; i++) {
        var x = i * (w / 14);
        g.fillStyle = (i % 2 === 0) ? '#b27b5b' : '#f8ecd6';
        g.fillRect(x, 0, w / 14 - 1.5, h);
        g.fillStyle = 'rgba(104, 62, 38, 0.16)';
        g.fillRect(x, 0, 2, h);
      }
    });
  }

  function texDumboPebble() {
    return makeTex('p3_dumbo', 256, 256, function (g, w, h) {
      /* 아래쪽 치마까지 매끄럽게 이어지는 파스텔 몽돌 블루-슬레이트 그라데이션 (얼룩·늘어짐 없음!) */
      var gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#9eb4d4'); gr.addColorStop(0.58, '#859cc0'); gr.addColorStop(1, '#6f86ab');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      var rnd = mkRand(311);
      for (var i = 0; i < 24; i++) {
        var x = rnd() * w, y = 24 + rnd() * (h * 0.56), r = 4 + rnd() * 6;
        g.fillStyle = rnd() > 0.4 ? 'rgba(232, 240, 252, 0.32)' : 'rgba(72, 92, 126, 0.16)';
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      }
    });
  }

  function texHermitShell() {
    return makeTex('p3_hermit', 256, 256, function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#faebd8'); gr.addColorStop(1, '#e6c6aa');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (var y = 20; y < h; y += 36) {
        g.fillStyle = 'rgba(216, 94, 128, 0.62)';
        g.fillRect(0, y, w, 12);
        g.fillStyle = 'rgba(255, 248, 242, 0.50)';
        g.fillRect(0, y - 3, w, 3);
      }
    });
  }

  function texRope() {
    return makeTex('p3_rope', 128, 128, function (g, w, h) {
      g.fillStyle = '#d4a668'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#855a2c'; g.lineWidth = 5;
      for (var i = -w; i < w * 2; i += 14) {
        g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke();
      }
      g.strokeStyle = 'rgba(255, 240, 206, 0.42)'; g.lineWidth = 2.5;
      for (var j = -w + 5; j < w * 2; j += 14) {
        g.beginPath(); g.moveTo(j, 0); g.lineTo(j + h, h); g.stroke();
      }
    });
  }

  function texApron() {
    return makeTex('p3_apron', 128, 128, function (g, w, h) {
      g.fillStyle = '#8e5d3a'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(252, 238, 212, 0.72)'; g.lineWidth = 3.5;
      g.setLineDash([7, 5]);
      g.strokeRect(12, 12, w - 24, h - 24);
      g.setLineDash([]);
      g.fillStyle = '#784c2e';
      g.fillRect(36, 46, 56, 44);
      g.strokeRect(38, 48, 52, 40);
    });
  }

  /* ── 공통 표정 레이어 (높은 세그먼트 + 생기 있는 하이라이트) ── */
  function buildEyePair(opts) {
    var g = new THREE.Group();
    var expr = opts.expr || 'base';
    var sep = opts.sep || 0.24;
    var y = opts.y || 0.05;
    var z = opts.z || 0.46;
    var sz = opts.sz || 0.088;
    var style = opts.style || 'bead';
    var inkCol = opts.inkCol || 0x3b2216;
    var mDark = matClay(0x1b1114, { rough: 0.08 });
    var mWhite = new THREE.MeshBasicMaterial({ color: 0xffffff });
    var mGold = matClay(0xebb038, { rough: 0.30, emissive: 0x523206, emissiveIntensity: 0.16 });
    var mCheek = matClay(opts.cheekCol || 0xf47a74, { rough: 0.62, emissive: 0x461212, emissiveIntensity: 0.14 });
    var bulbMat = opts.stalkBulbHex != null ? matClay(opts.stalkBulbHex, { rough: 0.54 }) : null;

    [-1, 1].forEach(function (dir) {
      var ex = dir * sep;
      var eg = new THREE.Group();
      eg.position.set(ex, y, z);

      if (bulbMat && (expr === 'happy' || expr === 'shy')) {
        var bSph = new THREE.Mesh(new THREE.SphereGeometry(sz * 1.02, 20, 16), bulbMat);
        bSph.position.z = -sz * 0.28;
        addRim(bSph, 0.012, inkCol);
        eg.add(bSph);
      }

      if (expr === 'happy') {
        var arc = new THREE.Mesh(new THREE.TorusGeometry(sz * 0.86, sz * 0.27, 12, 24, Math.PI), mDark);
        arc.position.set(0, -sz * 0.14, bulbMat ? sz * 0.68 : 0);
        eg.add(arc);
        [-sz * 0.86, sz * 0.86].forEach(function (cx) {
          var cap = new THREE.Mesh(new THREE.SphereGeometry(sz * 0.27, 12, 10), mDark);
          cap.position.set(cx, -sz * 0.14, bulbMat ? sz * 0.68 : 0);
          eg.add(cap);
        });
      } else if (expr === 'shy') {
        var zOff = bulbMat ? sz * 0.68 : 0;
        var sArc = new THREE.Mesh(new THREE.TorusGeometry(sz * 0.78, sz * 0.24, 12, 20, Math.PI * 0.85), mDark);
        sArc.rotation.z = Math.PI + (dir < 0 ? 0.26 : -0.06);
        sArc.position.set(0, sz * 0.08, zOff);
        eg.add(sArc);
        var shyDot = new THREE.Mesh(new THREE.SphereGeometry(sz * 0.34, 14, 12), mDark);
        shyDot.position.set(dir * -0.012, -0.01, zOff - 0.008);
        eg.add(shyDot);
      } else {
        var scale = (expr === 'wow') ? 1.20 : 1.0;
        if (style === 'amberW' || style === 'amberBar') {
          var s = sz * scale;
          var iris = new THREE.Mesh(new THREE.SphereGeometry(s * 1.15, 24, 18), mGold);
          iris.scale.set(1.06, 0.98, 0.72);
          addRim(iris, 0.011, inkCol);
          eg.add(iris);
          var mPupil = matClay(0x160e10, { rough: 0.42, specular: 0x20181a });
          if (style === 'amberW') {
            var wPts = [
              new THREE.Vector3(-s * 0.56, s * 0.22, s * 0.76),
              new THREE.Vector3(-s * 0.26, -s * 0.24, s * 0.85),
              new THREE.Vector3(0, s * 0.14, s * 0.88),
              new THREE.Vector3(s * 0.26, -s * 0.24, s * 0.85),
              new THREE.Vector3(s * 0.56, s * 0.22, s * 0.76)
            ];
            eg.add(makeTaperedTube(new THREE.CatmullRomCurve3(wPts), 22, 10, s * 0.18, s * 0.18, mPupil));
          } else {
            var bar = makeRoundedBlock(s * 1.20, s * 0.42, s * 0.26, s * 0.15, mPupil, 3);
            bar.position.z = s * 0.81;
            eg.add(bar);
          }
          var hi = new THREE.Mesh(new THREE.SphereGeometry(s * 0.26, 12, 10), mWhite);
          hi.position.set(-s * 0.34, s * 0.36, s * 0.90);
          eg.add(hi);
        } else {
          var rEye = style === 'dot' ? sz * 0.82 : sz;
          var ball = new THREE.Mesh(new THREE.SphereGeometry(rEye * scale, 22, 16), mDark);
          eg.add(ball);
          var h1 = new THREE.Mesh(new THREE.SphereGeometry(rEye * 0.34 * scale, 12, 10), mWhite);
          h1.position.set(-rEye * 0.28, rEye * 0.34, rEye * 0.82 * scale);
          eg.add(h1);
          if (expr === 'wow' || style === 'bead') {
            var h2 = new THREE.Mesh(new THREE.SphereGeometry(rEye * 0.17 * scale, 10, 8), mWhite);
            h2.position.set(rEye * 0.28, -rEye * 0.22, rEye * 0.84 * scale);
            eg.add(h2);
          }
        }
      }
      g.add(eg);

      if (!opts.noCheeks) {
        var chSc = expr === 'shy' ? 1.46 : expr === 'happy' ? 1.22 : 0.92;
        var ch = new THREE.Mesh(new THREE.SphereGeometry(0.064 * chSc, 16, 12), mCheek);
        ch.scale.set(1.32, 0.66, 0.40);
        ch.position.set(ex * 1.22, y - 0.115, z - 0.045);
        g.add(ch);
      }
    });

    if (!opts.noMouth) {
      var my = opts.mouthY != null ? opts.mouthY : (y - 0.11);
      var mz = opts.mouthZ != null ? opts.mouthZ : (z + 0.02);
      if (expr === 'wow') {
        var oMouth = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.017, 12, 22), mDark);
        oMouth.position.set(0, my, mz);
        g.add(oMouth);
      } else if (expr === 'happy') {
        var bigSm = new THREE.Mesh(new THREE.TorusGeometry(0.070, 0.019, 12, 22, Math.PI), mDark);
        bigSm.rotation.z = Math.PI; bigSm.position.set(0, my + 0.016, mz);
        g.add(bigSm);
      } else if (expr === 'shy') {
        var wSm = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.015, 10, 18, Math.PI), mDark);
        wSm.rotation.z = Math.PI; wSm.position.set(0, my, mz);
        g.add(wSm);
      } else {
        var sm = new THREE.Mesh(new THREE.TorusGeometry(0.050, 0.016, 10, 20, Math.PI), mDark);
        sm.rotation.z = Math.PI; sm.position.set(0, my + 0.005, mz);
        g.add(sm);
      }
    }
    return g;
  }

  function addExprAccents(root, expr) {
    if (expr === 'base') return;
    var mGold = matClay(0xfcd258, { rough: 0.22, metal: 0.55, emissive: 0x7c4c08, emissiveIntensity: 0.34 });
    var mCoral = matClay(0xf68c86, { rough: 0.38, emissive: 0x5c1c1a, emissiveIntensity: 0.24 });
    if (expr === 'happy') {
      function star4(r) {
        var s = new THREE.Shape();
        for (var i = 0; i < 8; i++) {
          var rad = (i % 2 === 0) ? r : r * 0.38;
          var a = i * Math.PI / 4;
          if (i === 0) s.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else s.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        s.closePath();
        var geo = new THREE.ExtrudeGeometry(s, { depth: 0.022, curveSegments: 8, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.012, bevelSegments: 3 });
        geo.center();
        return new THREE.Mesh(geo, mGold);
      }
      var s1 = star4(0.13); s1.position.set(0.58, 0.48, 0.34); s1.rotation.z = 0.25; addRim(s1, 0.012, 0x7c5012); root.add(s1);
      var s2 = star4(0.085); s2.position.set(-0.60, 0.38, 0.30); s2.rotation.z = -0.3; addRim(s2, 0.010, 0x7c5012); root.add(s2);
    } else if (expr === 'wow') {
      [[-0.58, 0.50, 0.62], [0.58, 0.52, -0.58], [0.66, 0.28, -1.15]].forEach(function (p) {
        var ray = makeRoundedBlock(0.056, 0.16, 0.04, 0.024, mGold, 3);
        ray.position.set(p[0], p[1], 0.28);
        ray.rotation.z = p[2];
        addRim(ray, 0.010, 0x7c5012);
        root.add(ray);
      });
    } else if (expr === 'shy') {
      [[-0.56, 0.22, 0.048], [0.58, 0.32, 0.062]].forEach(function (p) {
        var orb = new THREE.Mesh(new THREE.SphereGeometry(p[2], 18, 14), mCoral);
        orb.position.set(p[0], p[1], 0.30);
        addRim(orb, 0.010, 0x7e2e2c);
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
    var ink = 0x1a464c;
    var mBody = matClay(0xffffff, { map: texCuttle(), rough: 0.56 });
    var mTeal = matClay(0x429c9e, { rough: 0.58 });
    var mFin = matClay(0x6cc2bc, { rough: 0.58 });
    var mBeret = matClay(0x463d68, { rough: 0.74 });
    var mBrass = matClay(0xf2ca62, { rough: 0.22, metal: 0.85 });

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.50, 40, 30), mBody);
    head.scale.set(1.06, 0.96, 0.92); head.position.set(0, -0.02, 0);
    addRim(head, 0.020, ink); g.add(head);

    [-1, 1].forEach(function (dir) {
      var finCrv = new THREE.CatmullRomCurve3([
        new THREE.Vector3(dir * 0.44, 0.24, -0.08),
        new THREE.Vector3(dir * 0.62, 0.04, -0.02),
        new THREE.Vector3(dir * 0.58, -0.22, 0.04),
        new THREE.Vector3(dir * 0.38, -0.38, 0.02)
      ]);
      var fin = makeTaperedTube(finCrv, 22, 14, 0.072, 0.078, mFin);
      fin.scale.set(1, 1, 0.52); addRim(fin, 0.015, ink); g.add(fin);
    });

    [-0.22, -0.08, 0.08, 0.22].forEach(function (ax, idx) {
      var armCrv = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ax, -0.32, 0.14 + (idx === 1 || idx === 2 ? 0.05 : 0)),
        new THREE.Vector3(ax * 1.12, -0.46, 0.21 + (idx === 1 || idx === 2 ? 0.06 : 0)),
        new THREE.Vector3(ax * 1.24, -0.56, 0.25 + (idx === 1 || idx === 2 ? 0.05 : 0))
      ]);
      var arm = makeTaperedTube(armCrv, 14, 12, 0.058, 0.036, mTeal);
      addRim(arm, 0.013, ink); g.add(arm);
    });

    /* 40각 부드럽게 주름진 베레모 + 황금 핀 */
    var hatG = new THREE.Group();
    var beretGeo = new THREE.SphereGeometry(0.46, 40, 24);
    var bp = beretGeo.attributes.position;
    for (var bi = 0; bi < bp.count; bi++) {
      var bx = bp.getX(bi), by = bp.getY(bi), bz = bp.getZ(bi);
      var ba = Math.atan2(bz, bx);
      var dr = 1 + 0.04 * Math.sin(ba * 3 + 0.5);
      bp.setXYZ(bi, bx * 1.12 * dr, by * 0.42, bz * 1.05 * dr);
    }
    beretGeo.computeVertexNormals();
    var beret = new THREE.Mesh(beretGeo, mBeret);
    addRim(beret, 0.018, 0x221c36); hatG.add(beret);
    var band = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.052, 14, 36), matClay(0x2e2648, { rough: 0.78 }));
    band.rotation.x = Math.PI / 2; band.position.y = -0.10; hatG.add(band);
    var stemCrv = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.17, 0), new THREE.Vector3(0.03, 0.25, 0), new THREE.Vector3(0.06, 0.27, 0)]);
    hatG.add(makeTaperedTube(stemCrv, 10, 10, 0.030, 0.022, mBeret));
    var pinHead = new THREE.Mesh(new THREE.SphereGeometry(0.054, 16, 12), mBrass);
    pinHead.position.set(0.32, 0.02, 0.28); hatG.add(pinHead);
    hatG.position.set(0.06, 0.44, -0.02); hatG.rotation.set(-0.08, 0.06, -0.22);
    g.add(hatG);

    g.add(buildEyePair({ expr: expr, sep: 0.23, y: 0.04, z: 0.42, sz: 0.095, style: 'amberW', inkCol: ink, mouthY: -0.15, mouthZ: 0.45 }));
    applyPose(g, expr, [0.06, -0.16, 0]);
    return g;
  }

  /* 2. 모아 (goods · 랍스터 · #cdb94a · 머리 위 연필) */
  function buildLobster(expr) {
    var g = new THREE.Group();
    var ink = 0x624e14;
    var mBody = matClay(0xd4bc42, { rough: 0.56 });
    var mDark = matClay(0xa88c24, { rough: 0.60 });
    var mBelly = matClay(0xf2e088, { rough: 0.62 });
    var mPen = matClay(0xf4bc30, { rough: 0.46 });
    var mPink = matClay(0xf08c92, { rough: 0.60 });
    var mWood = matClay(0xdfb076, { rough: 0.68 });
    var mLead = matClay(0x282220, { rough: 0.36 });
    var mMetal = matClay(0xd6d4ca, { rough: 0.24, metal: 0.85 });

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.46, 36, 26), mBody);
    head.scale.set(0.98, 0.98, 0.94); head.position.set(0, -0.06, 0);
    addRim(head, 0.020, ink); g.add(head);

    var chest = new THREE.Mesh(new THREE.SphereGeometry(0.36, 28, 20), mBelly);
    chest.scale.set(0.92, 0.72, 0.55); chest.position.set(0, -0.34, 0.24);
    g.add(chest);

    [-1, 1].forEach(function (dir) {
      var stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.056, 0.20, 18), mDark);
      stalk.position.set(dir * 0.22, 0.22, 0.25); stalk.rotation.set(0.30, 0, dir * -0.18);
      addRim(stalk, 0.013, ink); g.add(stalk);

      var antCrv = new THREE.CatmullRomCurve3([
        new THREE.Vector3(dir * 0.22, 0.16, 0.12),
        new THREE.Vector3(dir * 0.50, 0.42, -0.06),
        new THREE.Vector3(dir * 0.70, 0.54, -0.26)
      ]);
      g.add(makeTaperedTube(antCrv, 18, 10, 0.028, 0.012, mDark));

      /* 둥글고 귀여운 조각 집게발 (원뿔 붙인 느낌 제거!) */
      var claw = makeSculptedClaw(mBody, mDark, ink, -dir, 0.96);
      claw.position.set(dir * 0.54, expr === 'happy' || expr === 'wow' ? -0.08 : -0.20, 0.26);
      claw.rotation.set(0.18, dir * -0.24, dir * -0.22);
      g.add(claw);
    });

    /* 머리 위 둥글게 정돈된 노란 연필 */
    var penG = new THREE.Group();
    var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.78, 6), mPen);
    shaft.rotation.z = Math.PI / 2; addRim(shaft, 0.014, 0x6e4e10); penG.add(shaft);
    var fer = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.09, 20), mMetal);
    fer.rotation.z = Math.PI / 2; fer.position.x = -0.43; penG.add(fer);
    var era = new THREE.Mesh(new THREE.SphereGeometry(0.064, 18, 14), mPink);
    era.scale.set(1.15, 1, 1); era.position.x = -0.50; addRim(era, 0.011, 0x7c343e); penG.add(era);
    var tipW = new THREE.Mesh(new THREE.ConeGeometry(0.064, 0.18, 18), mWood);
    tipW.rotation.z = -Math.PI / 2; tipW.position.x = 0.48; penG.add(tipW);
    var tipL = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.07, 14), mLead);
    tipL.rotation.z = -Math.PI / 2; tipL.position.x = 0.56; penG.add(tipL);
    penG.position.set(0.04, 0.49, 0.02); penG.rotation.set(0.10, -0.16, -0.07);
    g.add(penG);

    g.add(buildEyePair({ expr: expr, sep: 0.24, y: 0.30, z: 0.34, sz: 0.088, style: 'bead', stalkBulbHex: 0xf2de84, inkCol: ink, noCheeks: true, mouthY: -0.04, mouthZ: 0.44 }));
    var mChk = matClay(0xee7c58, { rough: 0.60 });
    [-0.24, 0.24].forEach(function (cx) {
      var ch = new THREE.Mesh(new THREE.SphereGeometry(expr === 'shy' ? 0.082 : 0.058, 16, 12), mChk);
      ch.scale.set(1.25, 0.65, 0.4); ch.position.set(cx, 0.0, 0.41); g.add(ch);
    });

    applyPose(g, expr, [0.06, -0.14, 0]);
    return g;
  }

  /* 3. 느루 (cafe · 앵무조개 · #a67c62 · 바리스타 주름 두건) */
  function buildNautilus(expr) {
    var g = new THREE.Group();
    var ink = 0x4e2e1c;
    var mShell = matClay(0xffffff, { map: texNautilusShell(), rough: 0.50 });
    var mHead = matClay(0xad7e62, { rough: 0.60 });
    var mHood = matClay(0x90644a, { rough: 0.62 });
    var mToque = matClay(0xfaf2e4, { rough: 0.72 });
    var mBand = matClay(0x6e4a34, { rough: 0.66 });

    var shell = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.23, 28, 48), mShell);
    shell.position.set(-0.06, 0.04, -0.22); shell.rotation.set(0.08, 0.42, 0.1);
    addRim(shell, 0.020, ink); g.add(shell);

    var face = new THREE.Mesh(new THREE.SphereGeometry(0.41, 36, 26), mHead);
    face.scale.set(0.98, 0.94, 0.88); face.position.set(0.04, -0.06, 0.12);
    addRim(face, 0.019, ink); g.add(face);

    for (var i = -3; i <= 3; i++) {
      var tx = 0.04 + i * 0.090;
      var tCrv = new THREE.CatmullRomCurve3([
        new THREE.Vector3(tx, -0.34, 0.20 - Math.abs(i) * 0.025),
        new THREE.Vector3(tx + i * 0.01, -0.45, 0.24 - Math.abs(i) * 0.03),
        new THREE.Vector3(tx + i * 0.022, -0.54, 0.26 - Math.abs(i) * 0.03)
      ]);
      var t = makeTaperedTube(tCrv, 12, 10, 0.040, 0.024, mHood);
      addRim(t, 0.011, ink); g.add(t);
    }

    /* 일체형 10주름 셰프·바리스타 모자(Toque — 구 4개 붙인 눈사람 느낌 완전 제거!) */
    var toqG = new THREE.Group();
    var band = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.32, 0.14, 36), mBand);
    addRim(band, 0.013, 0x3e2618); toqG.add(band);
    var puffProf = new THREE.SplineCurve([
      new THREE.Vector2(0.28, 0.06), new THREE.Vector2(0.36, 0.16),
      new THREE.Vector2(0.38, 0.28), new THREE.Vector2(0.26, 0.38),
      new THREE.Vector2(0.0, 0.40)
    ]).getPoints(18);
    var puffGeo = new THREE.LatheGeometry(puffProf, 48);
    var pp = puffGeo.attributes.position;
    for (var pi = 0; pi < pp.count; pi++) {
      var px = pp.getX(pi), py = pp.getY(pi), pz = pp.getZ(pi), pr = Math.hypot(px, pz);
      if (pr > 0.08 && py > 0.08) {
        var pa = Math.atan2(pz, px);
        var pl = 1 + 0.075 * Math.sin(pa * 8) * Math.sin(Math.min(1, (py - 0.06) / 0.32) * Math.PI);
        pp.setX(pi, px * pl); pp.setZ(pi, pz * pl);
      }
    }
    puffGeo.computeVertexNormals();
    var puff = new THREE.Mesh(puffGeo, mToque);
    addRim(puff, 0.017, 0x7c6852); toqG.add(puff);
    toqG.position.set(0.04, 0.35, 0.08); toqG.rotation.set(-0.08, -0.10, 0.06);
    g.add(toqG);

    g.add(buildEyePair({ expr: expr, sep: 0.20, y: -0.01, z: 0.46, sz: 0.074, style: 'dot', inkCol: ink, mouthY: -0.17, mouthZ: 0.48 }));
    applyPose(g, expr, [0.05, -0.18, 0]);
    return g;
  }

  /* 4. 토리 (sleep-1 · 오징어 · #9fb5a0 · 우편 모자) */
  function buildSquid(expr) {
    var g = new THREE.Group();
    var ink = 0x344c38;
    var mBody = matClay(0x94b698, { rough: 0.58 });
    var mFin = matClay(0x789c7c, { rough: 0.60 });
    var mCap = matClay(0x3e5c7c, { rough: 0.68 });
    var mBrim = matClay(0x2a405a, { rough: 0.64 });
    var mBrass = matClay(0xf4c85a, { rough: 0.22, metal: 0.85 });

    var mProf = new THREE.SplineCurve([
      new THREE.Vector2(0.0, -0.36), new THREE.Vector2(0.35, -0.30),
      new THREE.Vector2(0.43, -0.05), new THREE.Vector2(0.40, 0.24),
      new THREE.Vector2(0.31, 0.48), new THREE.Vector2(0.15, 0.62), new THREE.Vector2(0.0, 0.66)
    ]).getPoints(24);
    var mantle = new THREE.Mesh(new THREE.LatheGeometry(mProf, 44), mBody);
    mantle.position.set(0, -0.04, 0); addRim(mantle, 0.019, ink); g.add(mantle);

    [-1, 1].forEach(function (dir) {
      var sh = new THREE.Shape();
      sh.moveTo(0, 0.19);
      sh.quadraticCurveTo(dir * 0.24, 0.08, dir * 0.25, 0.0);
      sh.quadraticCurveTo(dir * 0.20, -0.10, 0, -0.17);
      sh.closePath();
      var fGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.042, curveSegments: 12, bevelEnabled: true, bevelThickness: 0.024, bevelSize: 0.022, bevelSegments: 4 });
      fGeo.center();
      var fin = new THREE.Mesh(fGeo, mFin);
      fin.position.set(dir * 0.37, 0.34, -0.06); fin.rotation.y = dir * -0.25;
      addRim(fin, 0.014, ink); g.add(fin);
    });

    [-0.24, -0.09, 0.09, 0.24].forEach(function (ax) {
      var crv = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ax, -0.33, 0.08),
        new THREE.Vector3(ax * 1.25, -0.50, 0.16),
        new THREE.Vector3(ax * 1.44, -0.45, 0.24)
      ]);
      var arm = makeTaperedTube(crv, 16, 12, 0.054, 0.032, mBody);
      addRim(arm, 0.012, ink); g.add(arm);
    });

    var capG = new THREE.Group();
    var dome = new THREE.Mesh(new THREE.SphereGeometry(0.37, 36, 22, 0, Math.PI * 2, 0, Math.PI * 0.56), mCap);
    dome.scale.set(1.06, 0.92, 1.06); addRim(dome, 0.017, 0x1e2c3e); capG.add(dome);
    var brim = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.37, 0.045, 32, 1, false, -Math.PI * 0.45, Math.PI * 0.9), mBrim);
    brim.position.set(0, 0.01, 0.18); brim.rotation.x = 0.14; addRim(brim, 0.013, 0x162232); capG.add(brim);
    var badge = makeRoundedBlock(0.15, 0.095, 0.028, 0.026, mBrass, 3);
    badge.position.set(0, 0.14, 0.35); capG.add(badge);
    capG.position.set(0, 0.28, 0.02); capG.rotation.set(-0.14, 0.05, 0.09);
    g.add(capG);

    g.add(buildEyePair({ expr: expr, sep: 0.19, y: -0.04, z: 0.39, sz: 0.092, style: 'bead', inkCol: ink, mouthY: -0.20, mouthZ: 0.41 }));
    applyPose(g, expr, [0.05, -0.14, 0]);
    return g;
  }

  /* 5. 소금 (sleep-2 · 게 · #c8b89a · 목공 앞치마) */
  function buildCrab(expr) {
    var g = new THREE.Group();
    var ink = 0x5c4a32;
    var mBody = matClay(0xceba96, { rough: 0.58 });
    var mRim = matClay(0xa8926a, { rough: 0.62 });
    var mApron = matClay(0xffffff, { map: texApron(), rough: 0.74 });
    var mStrap = matClay(0x6e4628, { rough: 0.72 });
    var mBrass = matClay(0xf0c458, { rough: 0.22, metal: 0.85 });
    var mPeg = matClay(0xe2b880, { rough: 0.64 });

    var shell = new THREE.Mesh(new THREE.SphereGeometry(0.50, 40, 28), mBody);
    shell.scale.set(1.22, 0.78, 0.86); shell.position.set(0, -0.02, 0);
    addRim(shell, 0.020, ink); g.add(shell);

    for (var i = -2; i <= 2; i++) {
      var bump = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 12), mRim);
      bump.position.set(i * 0.14, 0.26 - Math.abs(i) * 0.03, 0.26 - Math.abs(i) * 0.04);
      g.add(bump);
    }

    /* 둥글게 면취된 목공 앞치마 (정규화 UV로 주머니 박음질 깔끔하게!) */
    var bib = makeRoundedBlock(0.54, 0.34, 0.08, 0.045, mApron, 4);
    bib.position.set(0, -0.34, 0.34); addRim(bib, 0.013, 0x462a16); g.add(bib);
    var peg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.16, 14), mPeg);
    peg.position.set(0.07, -0.26, 0.40); peg.rotation.z = -0.22; addRim(peg, 0.009, 0x5c381a); g.add(peg);
    [-0.22, 0.22].forEach(function (sx) {
      var st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 14), mStrap);
      st.position.set(sx, -0.08, 0.36); st.rotation.x = -0.32; g.add(st);
      var rv = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), mBrass);
      rv.position.set(sx, -0.21, 0.40); g.add(rv);
    });

    [-1, 1].forEach(function (dir) {
      var stk = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.056, 0.22, 18), mRim);
      stk.position.set(dir * 0.24, 0.32, 0.20); stk.rotation.z = dir * -0.12;
      addRim(stk, 0.013, ink); g.add(stk);

      var claw = makeSculptedClaw(mBody, mRim, ink, -dir, 0.88);
      claw.position.set(dir * 0.58, expr === 'happy' ? -0.12 : -0.24, 0.24);
      claw.rotation.z = dir * -0.26;
      g.add(claw);
    });

    g.add(buildEyePair({ expr: expr, sep: 0.26, y: 0.42, z: 0.26, sz: 0.086, style: 'bead', stalkBulbHex: 0xdecba8, inkCol: ink, noCheeks: true, mouthY: -0.03, mouthZ: 0.44 }));
    var mChk = matClay(0xe88a72, { rough: 0.60 });
    [-0.28, 0.28].forEach(function (cx) {
      var ch = new THREE.Mesh(new THREE.SphereGeometry(expr === 'shy' ? 0.078 : 0.054, 16, 12), mChk);
      ch.scale.set(1.3, 0.65, 0.4); ch.position.set(cx, 0.02, 0.41); g.add(ch);
    });

    applyPose(g, expr, [0.06, -0.12, 0]);
    return g;
  }

  /* 6. 몽돌 (sleep-3 · 덤보문어 · #8898b0 · 일체형 8물결 치마 벨 + 말랑한 귀 — 얼룩/덩어리 구 완전 제거!) */
  function buildDumbo(expr) {
    var g = new THREE.Group();
    var ink = 0x32425c;
    var mBody = matClay(0xffffff, { map: texDumboPebble(), rough: 0.54, specular: 0x8ea4c4 });
    var mEar = matClay(0x96accb, { rough: 0.54 });

    /* 48×32 일체형 덤보문어 벨 + 아래쪽 8물결 프릴 치마 */
    var segR = 48, segH = 30;
    var bellCurve = new THREE.SplineCurve([
      new THREE.Vector2(0.0, -0.42), new THREE.Vector2(0.50, -0.40),
      new THREE.Vector2(0.55, -0.32), new THREE.Vector2(0.52, -0.14),
      new THREE.Vector2(0.49, 0.14), new THREE.Vector2(0.40, 0.40),
      new THREE.Vector2(0.22, 0.54), new THREE.Vector2(0.0, 0.58)
    ]);
    var bPts = bellCurve.getPoints(segH);
    var pos = [], uvs = [], idx = [];
    for (var ih = 0; ih <= segH; ih++) {
      var v = ih / segH;
      var r0 = Math.max(0, bPts[ih].x), yy = bPts[ih].y;
      var skirtEnv = yy < -0.18 ? Math.pow((-0.18 - yy) / 0.24, 1.4) : 0;
      for (var ir = 0; ir <= segR; ir++) {
        var u = ir / segR, th = u * Math.PI * 2;
        var wave = Math.sin(th * 8) * 0.048 * skirtEnv;
        var r = Math.max(0, r0 + wave);
        var dy = Math.sin(th * 8) * 0.022 * skirtEnv;
        pos.push(Math.cos(th) * r, yy + dy, Math.sin(th) * r);
        uvs.push(u, 1 - v);
      }
    }
    var stride = segR + 1;
    for (var a = 0; a < segH; a++) {
      for (var b = 0; b < segR; b++) {
        var p0 = a * stride + b, p1 = (a + 1) * stride + b;
        var p2 = (a + 1) * stride + (b + 1), p3 = a * stride + (b + 1);
        idx.push(p0, p1, p3, p1, p2, p3);
      }
    }
    var bellGeo = new THREE.BufferGeometry();
    bellGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    bellGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    bellGeo.setIndex(idx);
    bellGeo.computeVertexNormals();
    var bell = new THREE.Mesh(bellGeo, mBody);
    bell.position.set(0, -0.02, 0); addRim(bell, 0.020, ink); g.add(bell);

    [-1, 1].forEach(function (dir) {
      var ear = new THREE.Mesh(new THREE.SphereGeometry(0.24, 28, 20), mEar);
      ear.scale.set(1.32, 0.50, 0.70);
      var flap = expr === 'happy' ? 0.36 : expr === 'wow' ? 0.48 : expr === 'shy' ? -0.26 : 0.14;
      ear.position.set(dir * 0.54, 0.22 + flap * 0.14, -0.02);
      ear.rotation.set(0.08, dir * -0.15, dir * flap);
      addRim(ear, 0.017, ink); g.add(ear);
    });

    g.add(buildEyePair({ expr: expr, sep: 0.26, y: 0.02, z: 0.45, sz: 0.080, style: 'dot', inkCol: ink, mouthY: -0.14, mouthZ: 0.48 }));
    applyPose(g, expr, [0.06, -0.12, 0]);
    return g;
  }

  /* 7. 뱃고동 (sleep-4 · 큰 문어 · #d0a0a0 · 일체형 조각 머리 + 밧줄 머리띠 + 테이퍼드 촉수) */
  function buildOctopusBig(expr) {
    var g = new THREE.Group();
    var ink = 0x5c2e30;
    var mBody = matClay(0xd29696, { rough: 0.56 });
    var mSuck = matClay(0xf4dcd0, { rough: 0.62 });
    var mRope = matClay(0xffffff, { map: texRope(), rough: 0.78 });

    /* 두 구가 겹치던 어색한 이음새를 일체형 48각 조각 실루엣으로 통일! */
    var prof = new THREE.SplineCurve([
      new THREE.Vector2(0.0, -0.40), new THREE.Vector2(0.38, -0.36),
      new THREE.Vector2(0.52, -0.14), new THREE.Vector2(0.50, 0.14),
      new THREE.Vector2(0.45, 0.38), new THREE.Vector2(0.36, 0.58),
      new THREE.Vector2(0.18, 0.70), new THREE.Vector2(0.0, 0.72)
    ]).getPoints(28);
    var body = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), mBody);
    body.scale.set(1.02, 1.0, 0.96);
    body.position.set(0, -0.06, 0.0);
    addRim(body, 0.021, ink); g.add(body);

    for (var i = 0; i < 6; i++) {
      var a = (i - 2.5) * 0.48;
      var crv = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.sin(a) * 0.24, -0.34, Math.cos(a) * 0.22),
        new THREE.Vector3(Math.sin(a) * 0.48, -0.50, Math.cos(a) * 0.42),
        new THREE.Vector3(Math.sin(a) * 0.60, -0.39, Math.cos(a) * 0.50)
      ]);
      var leg = makeTaperedTube(crv, 18, 14, 0.094, 0.056, mBody);
      addRim(leg, 0.015, ink); g.add(leg);
      var sk = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), mSuck);
      sk.position.set(Math.sin(a) * 0.50, -0.48, Math.cos(a) * 0.45); g.add(sk);
    }

    var band = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.070, 16, 40), mRope);
    band.rotation.x = Math.PI / 2 - 0.14; band.position.set(0, 0.24, 0.01);
    addRim(band, 0.015, 0x563818); g.add(band);
    var knot = new THREE.Mesh(new THREE.SphereGeometry(0.105, 18, 14), mRope);
    knot.scale.set(1.15, 0.9, 0.9); knot.position.set(0.44, 0.22, 0.16);
    addRim(knot, 0.013, 0x563818); g.add(knot);
    var tailCrv = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.46, 0.20, 0.16),
      new THREE.Vector3(0.52, 0.08, 0.19),
      new THREE.Vector3(0.55, -0.02, 0.17)
    ]);
    g.add(makeTaperedTube(tailCrv, 12, 10, 0.040, 0.028, mRope));

    g.add(buildEyePair({ expr: expr, sep: 0.22, y: 0.00, z: 0.47, sz: 0.095, style: 'amberBar', inkCol: ink, mouthY: -0.19, mouthZ: 0.49 }));
    applyPose(g, expr, [0.04, -0.15, 0]);
    return g;
  }

  /* 8. 소라 (stylist · 소라게 · #c75c7a · 진짜 4단 나선 소라 껍데기 + 둥근 빗 셋!) */
  function buildHermit(expr) {
    var g = new THREE.Group();
    var ink = 0x622238;
    var mBody = matClay(0xd26282, { rough: 0.56 });
    var mDark = matClay(0xa2405e, { rough: 0.60 });
    var mShell = matClay(0xffffff, { map: texHermitShell(), rough: 0.50 });
    var mPaint = matClay(0x52cec4, { rough: 0.24, emissive: 0x164c48, emissiveIntensity: 0.20 });

    /* 단순 ConeGeometry 폐기 → 4단 통통한 나선 고둥 껍데기(LatheGeometry)! */
    var conchProf = new THREE.SplineCurve([
      new THREE.Vector2(0.0, -0.44), new THREE.Vector2(0.40, -0.42),
      new THREE.Vector2(0.46, -0.26), new THREE.Vector2(0.39, -0.14),
      new THREE.Vector2(0.35, -0.06), new THREE.Vector2(0.38, 0.06),
      new THREE.Vector2(0.28, 0.16), new THREE.Vector2(0.29, 0.26),
      new THREE.Vector2(0.18, 0.34), new THREE.Vector2(0.17, 0.42),
      new THREE.Vector2(0.07, 0.50), new THREE.Vector2(0.0, 0.54)
    ]).getPoints(32);
    var conch = new THREE.Mesh(new THREE.LatheGeometry(conchProf, 40), mShell);
    conch.position.set(-0.34, 0.16, -0.22);
    conch.rotation.set(-0.22, 0.12, 0.54);
    addRim(conch, 0.020, 0x703448); g.add(conch);

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 36, 26), mBody);
    head.scale.set(1.0, 0.94, 0.92); head.position.set(0.08, -0.08, 0.10);
    addRim(head, 0.019, ink); g.add(head);

    [-1, 1].forEach(function (dir) {
      var stk = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.24, 18), mDark);
      stk.position.set(0.08 + dir * 0.20, 0.24, 0.26); stk.rotation.set(0.24, 0, dir * -0.16);
      addRim(stk, 0.013, ink); g.add(stk);
    });

    /* 짝짝이 조각 집게 (큰 집게 끝에 청록 물감 방울!) */
    var bigClaw = makeSculptedClaw(mBody, mDark, ink, 1, 1.06);
    bigClaw.position.set(-0.42, expr === 'happy' ? -0.12 : -0.24, 0.34);
    bigClaw.rotation.z = 0.24; g.add(bigClaw);
    var dab = new THREE.Mesh(new THREE.SphereGeometry(0.088, 18, 14), mPaint);
    dab.position.set(-0.44, expr === 'happy' ? 0.04 : -0.08, 0.42); g.add(dab);

    var smClaw = makeSculptedClaw(mDark, mBody, ink, -1, 0.72);
    smClaw.position.set(0.56, -0.26, 0.30);
    smClaw.rotation.z = -0.28; g.add(smClaw);

    /* 둥글게 면취된 스타일링 빗 셋 (각진 BoxGeometry 빗 제거!) */
    var combCols = [0xfbe8c6, 0xf6bc54, 0x56c6be];
    var combInks = [0x785a32, 0x7c4e12, 0x1e5652];
    var combAngs = [-0.44, 0.02, 0.46];
    combCols.forEach(function (col, idx) {
      var cG = new THREE.Group();
      var mC = matClay(col, { rough: 0.38 });
      var back = makeRoundedBlock(0.26, 0.072, 0.036, 0.028, mC, 3);
      back.position.y = 0.12; addRim(back, 0.010, combInks[idx]); cG.add(back);
      for (var t = -2; t <= 2; t++) {
        var tooth = makeRoundedBlock(0.024, 0.13, 0.026, 0.010, mC, 2);
        tooth.position.set(t * 0.050, 0.02, 0); cG.add(tooth);
      }
      cG.position.set(0.08 + (idx - 1) * 0.16, 0.42 + (idx === 1 ? 0.06 : 0), 0.04);
      cG.rotation.z = -combAngs[idx];
      g.add(cG);
    });

    g.add(buildEyePair({ expr: expr, sep: 0.22, y: 0.34, z: 0.34, sz: 0.086, style: 'bead', stalkBulbHex: 0xe67c9a, inkCol: ink, noCheeks: true, mouthY: -0.06, mouthZ: 0.48 }));
    var mChk = matClay(0xf690a2, { rough: 0.60 });
    [-0.18, 0.34].forEach(function (cx) {
      var ch = new THREE.Mesh(new THREE.SphereGeometry(expr === 'shy' ? 0.078 : 0.052, 16, 12), mChk);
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
    sc.add(new THREE.HemisphereLight(0xf6f0e4, 0x7c563a, 0.72));
    var key = new THREE.DirectionalLight(0xfff0d6, 0.82);
    key.position.set(2.4, 3.2, 3.0);
    sc.add(key);
    var rim = new THREE.DirectionalLight(0xffd27a, 0.56);
    rim.position.set(-2.6, 2.0, -2.2);
    sc.add(rim);
    var fill = new THREE.DirectionalLight(0xa8d2ee, 0.34);
    fill.position.set(-2.0, -0.4, 2.4);
    sc.add(fill);
  }

  function bakeAll(szOpt) {
    var SZ = szOpt || 384;
    var ren = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
    ren.setPixelRatio(1);
    ren.setSize(SZ, SZ, false);
    if ('outputColorSpace' in ren && THREE.SRGBColorSpace) ren.outputColorSpace = THREE.SRGBColorSpace;
    else if ('outputEncoding' in ren && THREE.sRGBEncoding) ren.outputEncoding = THREE.sRGBEncoding;
    if (THREE.ACESFilmicToneMapping != null) {
      ren.toneMapping = THREE.ACESFilmicToneMapping;
      ren.toneMappingExposure = 0.86;
    }

    var sc = new THREE.Scene();
    addStudioLights(sc);
    var cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
    cam.position.set(0, 0.12, 3.38);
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
