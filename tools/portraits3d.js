/* tools/portraits3d.js — 100% 코드 기반 Three.js 주민 8명 × 4표정(32종) 얼굴·표정 클로즈업 초상 (v4 인게임 3D 모델 완전 일치)
 *
 * 원칙:
 *  - AI 생성형 이미지 0장 · 순수 Three.js 절차적 지오메트리 + 결정적 Canvas 텍스처만 사용
 *  - js/npc.js 명단(color · hat · body) 및 js/scene3d.js(VB.* · vilHatParts · OCT_WEAR · VC)의 실제 인게임 3D 모델과
 *    몸색 · 모자/소품 색 · 소품 위치 · 눈 형태 · 차분한 무광 점토(Soft Toy) 질감을 100% 일치시킴
 *  - 전신 원거리 구도 대신 얼굴과 표정이 화면의 ~78%를 채우는 따뜻한 바스트 클로즈업 구도
 *  - 과한 플라스틱 광택 · 두꺼운 검은 외곽선 · 떠다니는 장식(별/광선) 제거 → 표정 자체로 감정 전달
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

  /* 인게임 Soft Toy(lambert)와 결을 맞춘 차분한 무광 점토 재질 (과한 도자기/플라스틱 광택 제거) */
  function matClay(hex, opts) {
    var o = opts || {};
    var rough = o.rough != null ? o.rough : 0.84;
    var shine = o.shininess != null ? o.shininess : Math.max(4, Math.round((1 - rough) * (1 - rough) * 42));
    var spec = o.specular != null ? o.specular : (rough < 0.30 ? 0x6a6462 : 0x261d17);
    var p = {
      color: hex,
      shininess: shine,
      specular: new THREE.Color(spec)
    };
    if (o.map) p.map = o.map;
    if (o.emissive != null) {
      p.emissive = o.emissive;
      p.emissiveIntensity = o.emissiveIntensity != null ? o.emissiveIntensity : 0.10;
    }
    if (o.doubleSide) p.side = THREE.DoubleSide;
    return new THREE.MeshPhongMaterial(p);
  }

  /* 아주 은은하고 얇은 동색 윤곽선 (과한 블렌더 외곽선 제거, 작은 초상에서도 실루엣만 깔끔히 정리) */
  var INK_CACHE = {};
  function getInkMat(col) {
    var c = col != null ? col : 0x3b2a20;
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
      var t = (thickness || 0.015) * 0.44;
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
      bevelThickness: r * 0.42, bevelSize: r * 0.38, bevelSegments: Math.max(3, seg || 4)
    });
    g.center();
    return new THREE.Mesh(g, mat);
  }

  /* 바깥쪽 법선(outward winding)이 보장된 부드러운 테이퍼드 3D 튜브 */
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

  /* ── 절차적 캐릭터 무늬 텍스처 (인게임 scene3d.js 색조와 100% 일치) ── */
  function texCuttle() {
    return makeTex('p4_cuttle', 256, 256, function (g, w, h) {
      /* 시침 실제 몸색 #3f9c9c + 등 위쪽의 차분한 얼룩말 줄무늬 */
      var gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#49a8a8'); gr.addColorStop(0.55, '#3f9c9c'); gr.addColorStop(1, '#338385');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(30, 68, 72, 0.34)'; g.lineWidth = 10; g.lineCap = 'round';
      for (var y = 24; y < h * 0.44; y += 26) {
        g.beginPath();
        for (var x = 0; x <= w; x += 16) {
          var yy = y + Math.sin(x * 0.05 + y * 0.06) * 4;
          if (x === 0) g.moveTo(x, yy); else g.lineTo(x, yy);
        }
        g.stroke();
      }
    });
  }

  function texNautilusShell() {
    return makeTex('p4_naut', 256, 256, function (g, w, h) {
      /* 느루 껍데기: 크림(#efe3c8) + 몸색(#a67c62) 50% 바탕 + 짙은 갈색 줄무늬 */
      g.fillStyle = '#d3bfa2'; g.fillRect(0, 0, w, h);
      for (var i = 0; i < 12; i++) {
        var x = i * (w / 12);
        g.fillStyle = (i % 2 === 0) ? '#6e4e3f' : '#e6d6bc';
        g.fillRect(x, 0, w / 12 - 1, h);
      }
    });
  }

  function texDumboPebble() {
    return makeTex('p4_dumbo', 256, 256, function (g, w, h) {
      /* 몽돌 실제 몸색 #8898b0 + 정수리 위쪽의 은은한 조약돌 얼룩 */
      var gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#96a6be'); gr.addColorStop(0.6, '#8898b0'); gr.addColorStop(1, '#798aa2');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      var rnd = mkRand(311);
      for (var i = 0; i < 16; i++) {
        var x = rnd() * w, y = 20 + rnd() * (h * 0.34), r = 5 + rnd() * 6;
        g.fillStyle = 'rgba(218, 228, 242, 0.38)';
        g.beginPath(); g.ellipse(x, y, r, r * 0.65, 0, 0, Math.PI * 2); g.fill();
      }
    });
  }

  function texHermitShell() {
    return makeTex('p4_hermit', 256, 256, function (g, w, h) {
      /* 소라 껍데기: 크림(#efe3c8) + 장미분홍(#c75c7a) 줄무늬 */
      g.fillStyle = '#efe3c8'; g.fillRect(0, 0, w, h);
      for (var y = 18; y < h; y += 40) {
        g.fillStyle = '#d47f96';
        g.fillRect(0, y, w, 16);
      }
    });
  }

  function texRope() {
    return makeTex('p4_rope', 128, 128, function (g, w, h) {
      g.fillStyle = '#c9a152'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#8f6b2e'; g.lineWidth = 5;
      for (var i = -w; i < w * 2; i += 14) {
        g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h * 0.55, h); g.stroke();
      }
    });
  }

  /* ── 공통 얼굴 표정 생성기 (인게임 눈 6종 그대로 + 4표정이 클로즈업에서 한눈에 읽히도록) ──
   * style:
   *   'amberW'   시침 (호박색 눈 #e6a95a + W 눈동자)
   *   'amberBar' 뱃고동 (금빛 눈 #e8c35a + 가로 막대 눈동자)
   *   'big'      토리 (흰자 테 + 큰 까만 눈동자)
   *   'pin'      느루 (옅은 테 + 둥근 까만 눈)
   *   'dot'      몽돌 (작고 동글동글한 점 눈)
   *   'bead'     모아 · 소금 · 소라 (자루 끝 구슬 눈)
   */
  function buildEyePair(opts) {
    var g = new THREE.Group();
    var expr = opts.expr || 'base';
    var sep = opts.sep || 0.22;
    var y = opts.y != null ? opts.y : 0.04;
    var z = opts.z != null ? opts.z : 0.44;
    var sz = opts.sz || 0.092;
    var style = opts.style || 'bead';
    var inkCol = opts.inkCol || 0x3b2a20;

    var mDark = matClay(0x16121c, { rough: 0.34, shininess: 18, specular: 0x26222c });
    var mPupil = matClay(0x141018, { rough: 0.62, shininess: 6, specular: 0x1a1620 });
    var mWhite = new THREE.MeshBasicMaterial({ color: 0xfffaf2 });
    var mSclera = matClay(0xfff6ea, { rough: 0.78 });
    var mGoldW = matClay(0xe2a048, { rough: 0.58 });
    var mGoldB = matClay(0xe4ba48, { rough: 0.58 });
    var mPinRim = matClay(opts.pinRimHex || 0x9b8c80, { rough: 0.80 });
    var mCheek = matClay(opts.cheekCol || 0xe27268, { rough: 0.88, emissive: 0x3a1010, emissiveIntensity: 0.12 });
    var bulbMat = opts.stalkBulbHex != null ? matClay(opts.stalkBulbHex, { rough: 0.84 }) : null;

    [-1, 1].forEach(function (dir) {
      var ex = dir * sep;
      var eg = new THREE.Group();
      eg.position.set(ex, y, z);

      if (bulbMat && (expr === 'happy' || expr === 'shy')) {
        var bSph = new THREE.Mesh(new THREE.SphereGeometry(sz * 1.04, 22, 16), bulbMat);
        bSph.position.z = -sz * 0.26;
        addRim(bSph, 0.012, inkCol);
        eg.add(bSph);
      }

      if (expr === 'happy') {
        var zOffH = bulbMat ? sz * 0.70 : 0.01;
        var arc = new THREE.Mesh(new THREE.TorusGeometry(sz * 0.90, sz * 0.27, 12, 24, Math.PI), mDark);
        arc.position.set(0, -sz * 0.14, zOffH);
        eg.add(arc);
        [-sz * 0.90, sz * 0.90].forEach(function (cx) {
          var cap = new THREE.Mesh(new THREE.SphereGeometry(sz * 0.27, 12, 10), mDark);
          cap.position.set(cx, -sz * 0.14, zOffH);
          eg.add(cap);
        });
      } else if (expr === 'shy') {
        var zOffS = bulbMat ? sz * 0.70 : 0.01;
        /* 귀여운 수줍은 반달 감은 눈(아래로 부드럽게 휜 곡선) */
        var sArc = new THREE.Mesh(new THREE.TorusGeometry(sz * 0.84, sz * 0.25, 12, 22, Math.PI * 0.86), mDark);
        sArc.rotation.z = Math.PI + (dir < 0 ? 0.20 : 0.04);
        sArc.position.set(0, sz * 0.14, zOffS);
        eg.add(sArc);
        var shyDot = new THREE.Mesh(new THREE.SphereGeometry(sz * 0.30, 14, 12), mDark);
        shyDot.position.set(dir * -0.014, -0.01, zOffS + 0.004);
        eg.add(shyDot);
      } else {
        var scale = (expr === 'wow') ? 1.18 : 1.0;
        var s = sz * scale;
        if (style === 'amberW' || style === 'amberBar') {
          var iris = new THREE.Mesh(new THREE.SphereGeometry(s * 1.18, 24, 18), style === 'amberW' ? mGoldW : mGoldB);
          iris.scale.set(1.06, 0.98, 0.70);
          addRim(iris, 0.010, inkCol);
          eg.add(iris);
          if (style === 'amberW') {
            var wPts = [
              new THREE.Vector3(-s * 0.56, s * 0.22, s * 0.74),
              new THREE.Vector3(-s * 0.26, -s * 0.22, s * 0.84),
              new THREE.Vector3(0, s * 0.14, s * 0.87),
              new THREE.Vector3(s * 0.26, -s * 0.22, s * 0.84),
              new THREE.Vector3(s * 0.56, s * 0.22, s * 0.74)
            ];
            eg.add(makeTaperedTube(new THREE.CatmullRomCurve3(wPts), 22, 10, s * 0.17, s * 0.17, mPupil));
          } else {
            var bar = makeRoundedBlock(s * 1.18, s * 0.42, s * 0.24, s * 0.14, mPupil, 3);
            bar.position.z = s * 0.78;
            eg.add(bar);
          }
          var hiG = new THREE.Mesh(new THREE.SphereGeometry(s * 0.24, 12, 10), mWhite);
          hiG.position.set(-s * 0.36, s * 0.36, s * 0.88);
          eg.add(hiG);
        } else if (style === 'big') {
          var scBall = new THREE.Mesh(new THREE.SphereGeometry(s * 1.14, 24, 18), mSclera);
          scBall.scale.set(1, 1, 0.68);
          addRim(scBall, 0.009, inkCol);
          eg.add(scBall);
          var pup = new THREE.Mesh(new THREE.SphereGeometry(s * 0.92, 22, 16), mDark);
          pup.scale.set(1, 1, 0.72);
          pup.position.set(0, -s * 0.02, s * 0.24);
          eg.add(pup);
          var hb1 = new THREE.Mesh(new THREE.SphereGeometry(s * 0.30, 12, 10), mWhite);
          hb1.position.set(-s * 0.26, s * 0.30, s * 0.86);
          eg.add(hb1);
        } else if (style === 'pin') {
          var rimBall = new THREE.Mesh(new THREE.SphereGeometry(s * 1.10, 22, 16), mPinRim);
          rimBall.scale.set(1, 1, 0.55);
          eg.add(rimBall);
          var pCore = new THREE.Mesh(new THREE.SphereGeometry(s * 0.86, 20, 14), mDark);
          pCore.scale.set(1, 1, 0.64);
          pCore.position.z = s * 0.22;
          eg.add(pCore);
          var hp1 = new THREE.Mesh(new THREE.SphereGeometry(s * 0.26, 12, 10), mWhite);
          hp1.position.set(-s * 0.24, s * 0.28, s * 0.76);
          eg.add(hp1);
        } else {
          var rEye = style === 'dot' ? s * 0.84 : s;
          var ball = new THREE.Mesh(new THREE.SphereGeometry(rEye, 22, 16), mDark);
          eg.add(ball);
          var h1 = new THREE.Mesh(new THREE.SphereGeometry(rEye * 0.30, 12, 10), mWhite);
          h1.position.set(-rEye * 0.26, rEye * 0.30, rEye * 0.84);
          eg.add(h1);
        }
      }
      g.add(eg);

      if (!opts.noCheeks) {
        var chSc = expr === 'shy' ? 1.45 : expr === 'happy' ? 1.18 : 0.86;
        var ch = new THREE.Mesh(new THREE.SphereGeometry(0.056 * chSc, 16, 12), mCheek);
        ch.scale.set(1.32, 0.62, 0.34);
        ch.position.set(ex * 1.24, y - 0.115, z - 0.03);
        g.add(ch);
      }
    });

    if (!opts.noMouth) {
      var my = opts.mouthY != null ? opts.mouthY : (y - 0.11);
      var mz = opts.mouthZ != null ? opts.mouthZ : (z + 0.02);
      if (expr === 'wow') {
        var oMouth = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.017, 12, 22), mDark);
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

  function applyPose(g, expr, baseRot) {
    var rx = baseRot[0], ry = baseRot[1], rz = baseRot[2];
    if (expr === 'happy') { rx -= 0.05; rz += 0.07; g.position.y += 0.03; }
    else if (expr === 'shy') { rx += 0.10; ry += 0.14; rz -= 0.09; g.position.y -= 0.025; }
    else if (expr === 'wow') { rx -= 0.07; g.position.y += 0.04; g.scale.multiplyScalar(1.03); }
    g.rotation.set(rx, ry, rz);
  }

  /* 1. 시침 (clothes · 갑오징어 · #3f9c9c · 네이비 베레모 #2a3f6a · W 호박눈) */
  function buildCuttle(expr) {
    var g = new THREE.Group();
    var ink = 0x1d474a;
    var mBody = matClay(0xffffff, { map: texCuttle(), rough: 0.82 });
    var mFin = matClay(0x62b8b4, { rough: 0.84 });
    var mBeret = matClay(0x2a3f6a, { rough: 0.86 });

    /* 넓은 갑오징어 머리 + 등 클로즈업 */
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.46, 38, 28), mBody);
    head.scale.set(1.12, 0.94, 0.94); head.position.set(0, -0.02, 0);
    addRim(head, 0.016, ink); g.add(head);

    /* 둘레 지느러미가 볼 옆으로 살짝 보이게 */
    [-1, 1].forEach(function (dir) {
      var finCrv = new THREE.CatmullRomCurve3([
        new THREE.Vector3(dir * 0.42, 0.10, -0.10),
        new THREE.Vector3(dir * 0.56, -0.10, -0.06),
        new THREE.Vector3(dir * 0.48, -0.32, -0.02)
      ]);
      var fin = makeTaperedTube(finCrv, 18, 12, 0.064, 0.072, mFin);
      fin.scale.set(1, 1, 0.48); addRim(fin, 0.012, ink); g.add(fin);
    });

    /* 인게임 OCT_WEAR.beret 그대로: 네이비(#2a3f6a) 납작 베레모 + 꼭지 */
    var hatG = new THREE.Group();
    var beretGeo = new THREE.SphereGeometry(0.44, 36, 22);
    beretGeo.scale(1.12, 0.42, 1.06);
    var beret = new THREE.Mesh(beretGeo, mBeret);
    addRim(beret, 0.015, 0x182644); hatG.add(beret);
    var stem = new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 10), mBeret);
    stem.scale.set(0.9, 1.3, 0.9); stem.position.set(-0.02, 0.19, 0); hatG.add(stem);
    hatG.position.set(0.05, 0.39, -0.02); hatG.rotation.set(-0.06, 0.04, -0.20);
    g.add(hatG);

    g.add(buildEyePair({ expr: expr, sep: 0.24, y: 0.03, z: 0.41, sz: 0.102, style: 'amberW', inkCol: ink, mouthY: -0.16, mouthZ: 0.44 }));
    applyPose(g, expr, [0.04, -0.12, 0]);
    return g;
  }

  /* 2. 모아 (goods · 랍스터 · #cdb94a · 오른쪽 귀 뒤 대각선 노란 연필 · 자루 눈 · 긴 더듬이) */
  function buildLobster(expr) {
    var g = new THREE.Group();
    var ink = 0x62541c;
    var mBody = matClay(0xcdb94a, { rough: 0.82 });
    var mDark = matClay(0x9a882e, { rough: 0.84 });
    var mPale = matClay(0xe8dc8e, { rough: 0.84 });
    var mPen = matClay(0xf0ae2e, { rough: 0.72 });
    var mPink = matClay(0xf2a6c0, { rough: 0.80 });
    var mWood = matClay(0xb98552, { rough: 0.82 });
    var mLead = matClay(0x282220, { rough: 0.55 });

    /* 둥글고 따뜻한 랍스터 얼굴 클로즈업 */
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.44, 36, 26), mBody);
    head.scale.set(1.02, 0.96, 0.94); head.position.set(0, -0.06, 0);
    addRim(head, 0.016, ink); g.add(head);

    /* 앞가슴(밝은 배) 살짝만 */
    var chest = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 18), mPale);
    chest.scale.set(0.92, 0.65, 0.54); chest.position.set(0, -0.36, 0.18);
    g.add(chest);

    /* 작은 이마뿔 */
    var horn = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.16, 12), mBody);
    horn.position.set(0, 0.34, 0.16); horn.rotation.x = 0.52;
    g.add(horn);

    /* 자루 눈 + 뒤로 휘는 긴 더듬이 */
    var stalkLift = expr === 'wow' ? 0.04 : expr === 'happy' ? 0.02 : expr === 'shy' ? -0.02 : 0;
    [-1, 1].forEach(function (dir) {
      var stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.052, 0.22, 16), mBody);
      stalk.position.set(dir * 0.20, 0.22 + stalkLift * 0.5, 0.24);
      stalk.rotation.set(0.28, 0, dir * -0.18);
      addRim(stalk, 0.011, ink); g.add(stalk);

      var antCrv = new THREE.CatmullRomCurve3([
        new THREE.Vector3(dir * 0.16, 0.24, 0.04),
        new THREE.Vector3(dir * 0.42, 0.46, -0.14),
        new THREE.Vector3(dir * 0.56, 0.54, -0.34)
      ]);
      g.add(makeTaperedTube(antCrv, 16, 10, 0.024, 0.011, mDark));
    });

    /* 인게임 vilHatParts('pencil') 그대로: 오른쪽 귀 뒤에 대각선으로 꽂힌 노란 연필! */
    var penG = new THREE.Group();
    var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.56, 6), mPen);
    addRim(shaft, 0.012, 0x6e4e10); penG.add(shaft);
    var era = new THREE.Mesh(new THREE.CylinderGeometry(0.070, 0.070, 0.13, 6), mPink);
    era.position.y = 0.345; addRim(era, 0.010, 0x7c3448); penG.add(era);
    var tipW = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.19, 6), mWood);
    tipW.rotation.x = Math.PI; tipW.position.y = -0.375; penG.add(tipW);
    var tipL = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.065, 6), mLead);
    tipL.rotation.x = Math.PI; tipL.position.y = -0.455; penG.add(tipL);
    /* 화면 오른쪽(귀 뒤)에서 분홍 지우개가 위·바깥으로 솟고 심은 관자놀이 쪽으로 내려오게 */
    penG.position.set(0.42, 0.24, -0.02);
    penG.rotation.set(0.32, -0.22, -0.46);
    g.add(penG);

    g.add(buildEyePair({
      expr: expr, sep: 0.22, y: 0.31 + stalkLift, z: 0.32, sz: 0.092,
      style: 'bead', stalkBulbHex: 0xdfd074, inkCol: ink, noCheeks: true, mouthY: -0.04, mouthZ: 0.42
    }));
    var mChk = matClay(0xe88662, { rough: 0.88 });
    [-0.23, 0.23].forEach(function (cx) {
      var ch = new THREE.Mesh(new THREE.SphereGeometry(expr === 'shy' ? 0.074 : 0.052, 16, 12), mChk);
      ch.scale.set(1.26, 0.62, 0.34); ch.position.set(cx, 0.02, 0.40); g.add(ch);
    });

    applyPose(g, expr, [0.04, -0.10, 0]);
    return g;
  }

  /* 3. 느루 (cafe · 앵무조개 · #a67c62 · 크림-갈색 줄무늬 껍데기 + 흰 셰프 모자 + 짙은 띠 + 바늘구멍 눈) */
  function buildNautilus(expr) {
    var g = new THREE.Group();
    var ink = 0x4e3224;
    var mShell = matClay(0xffffff, { map: texNautilusShell(), rough: 0.80 });
    var mFace = matClay(0xa67c62, { rough: 0.84 });
    var mCuff = matClay(0xd7c4ad, { rough: 0.86 });
    var mToque = matClay(0xfbf6ea, { rough: 0.86 });
    var mBand = matClay(0x5e4134, { rough: 0.84 });

    /* 뒤쪽 앵무조개 껍데기 (얼굴 뒤로 둥글게 감쌈) */
    var shell = new THREE.Mesh(new THREE.SphereGeometry(0.48, 36, 26), mShell);
    shell.scale.set(0.92, 1.02, 0.88); shell.position.set(-0.08, 0.04, -0.22);
    addRim(shell, 0.016, ink); g.add(shell);

    /* 앞쪽 몸색 두건 = 얼굴 (#a67c62) */
    var face = new THREE.Mesh(new THREE.SphereGeometry(0.41, 36, 26), mFace);
    face.scale.set(1.04, 0.94, 0.86); face.position.set(0.03, -0.05, 0.14);
    addRim(face, 0.015, ink); g.add(face);

    /* 턱 밑 크림 소매 입구 + 짧은 촉수 살짝 */
    var cuff = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 16), mCuff);
    cuff.scale.set(1.12, 0.44, 0.80); cuff.position.set(0.03, -0.36, 0.14);
    g.add(cuff);
    for (var i = -2; i <= 2; i++) {
      var tx = 0.03 + i * 0.095;
      var tCrv = new THREE.CatmullRomCurve3([
        new THREE.Vector3(tx, -0.38, 0.24),
        new THREE.Vector3(tx + i * 0.01, -0.49, 0.27)
      ]);
      g.add(makeTaperedTube(tCrv, 8, 8, 0.036, 0.024, mCuff));
    }

    /* 인게임 vilHatParts('toque') 그대로: 짙은 띠 + 흰 셰프 모자 */
    var toqG = new THREE.Group();
    var band = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.30, 0.11, 32), mBand);
    addRim(band, 0.011, 0x3b261c); toqG.add(band);
    var puffProf = new THREE.SplineCurve([
      new THREE.Vector2(0.26, 0.05), new THREE.Vector2(0.34, 0.14),
      new THREE.Vector2(0.35, 0.25), new THREE.Vector2(0.24, 0.34),
      new THREE.Vector2(0.0, 0.36)
    ]).getPoints(16);
    var puffGeo = new THREE.LatheGeometry(puffProf, 44);
    var pp = puffGeo.attributes.position;
    for (var pi = 0; pi < pp.count; pi++) {
      var px = pp.getX(pi), py = pp.getY(pi), pz = pp.getZ(pi), pr = Math.hypot(px, pz);
      if (pr > 0.08 && py > 0.07) {
        var pa = Math.atan2(pz, px);
        var pl = 1 + 0.06 * Math.sin(pa * 8) * Math.sin(Math.min(1, (py - 0.05) / 0.30) * Math.PI);
        pp.setX(pi, px * pl); pp.setZ(pi, pz * pl);
      }
    }
    puffGeo.computeVertexNormals();
    var puff = new THREE.Mesh(puffGeo, mToque);
    addRim(puff, 0.014, 0x826f5d); toqG.add(puff);
    toqG.position.set(0.01, 0.34, 0.02); toqG.rotation.set(-0.08, -0.08, 0.04);
    g.add(toqG);

    g.add(buildEyePair({
      expr: expr, sep: 0.20, y: 0.02, z: 0.47, sz: 0.090,
      style: 'pin', pinRimHex: 0xb6a89c, inkCol: ink, mouthY: -0.15, mouthZ: 0.49
    }));
    applyPose(g, expr, [0.04, -0.14, 0]);
    return g;
  }

  /* 4. 토리 (sleep-1 · 오징어 · #9fb5a0 · 빨간 야구모자 #b04a3c · 큰 눈) */
  function buildSquid(expr) {
    var g = new THREE.Group();
    var ink = 0x3b4d3e;
    var mBody = matClay(0x9fb5a0, { rough: 0.84 });
    var mFin = matClay(0xb8cbb6, { rough: 0.84 });
    /* 인게임 VC.red (#b04a3c) · VC.roofRL (#6a2c2c) · VC.cream (#efe3c8) 100% 일치! */
    var mCap = matClay(0xb04a3c, { rough: 0.84 });
    var mBrim = matClay(0x6a2c2c, { rough: 0.82 });
    var mBtn = matClay(0xefe3c8, { rough: 0.82 });

    /* 오징어 얼굴 + 위쪽 몸통 클로즈업 */
    var mProf = new THREE.SplineCurve([
      new THREE.Vector2(0.0, -0.44), new THREE.Vector2(0.38, -0.36),
      new THREE.Vector2(0.44, -0.10), new THREE.Vector2(0.41, 0.16),
      new THREE.Vector2(0.35, 0.42), new THREE.Vector2(0.22, 0.56), new THREE.Vector2(0.0, 0.60)
    ]).getPoints(24);
    var mantle = new THREE.Mesh(new THREE.LatheGeometry(mProf, 42), mBody);
    mantle.position.set(0, -0.06, 0); addRim(mantle, 0.016, ink); g.add(mantle);

    /* 마름모 화살촉 지느러미가 모자 옆 뒤로 살짝 */
    [-1, 1].forEach(function (dir) {
      var sh = new THREE.Shape();
      sh.moveTo(0, 0.16);
      sh.quadraticCurveTo(dir * 0.24, 0.06, dir * 0.24, 0.0);
      sh.quadraticCurveTo(dir * 0.18, -0.09, 0, -0.14);
      sh.closePath();
      var fGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.036, curveSegments: 10, bevelEnabled: true, bevelThickness: 0.020, bevelSize: 0.018, bevelSegments: 3 });
      fGeo.center();
      var fin = new THREE.Mesh(fGeo, mFin);
      fin.position.set(dir * 0.35, 0.24, -0.08); fin.rotation.y = dir * -0.22;
      addRim(fin, 0.011, ink); g.add(fin);
    });

    /* 인게임 빨간 야구모자 + 짙은 붉은 챙 + 크림 꼭지 */
    var capG = new THREE.Group();
    var dome = new THREE.Mesh(new THREE.SphereGeometry(0.39, 36, 22, 0, Math.PI * 2, 0, Math.PI * 0.58), mCap);
    dome.scale.set(1.04, 0.84, 1.04); addRim(dome, 0.014, 0x5c221c); capG.add(dome);
    var brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.044, 30, 1, false, -Math.PI * 0.44, Math.PI * 0.88), mBrim);
    brim.position.set(0, 0.01, 0.18); brim.rotation.x = 0.14; addRim(brim, 0.011, 0x3e1818); capG.add(brim);
    var topBtn = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 10), mBtn);
    topBtn.position.set(0, 0.34, 0); capG.add(topBtn);
    capG.position.set(0, 0.25, 0.01); capG.rotation.set(-0.10, 0.04, 0.06);
    g.add(capG);

    g.add(buildEyePair({ expr: expr, sep: 0.20, y: -0.04, z: 0.41, sz: 0.098, style: 'big', inkCol: ink, mouthY: -0.22, mouthZ: 0.43 }));
    applyPose(g, expr, [0.04, -0.10, 0]);
    return g;
  }

  /* 5. 소금 (sleep-2 · 게 · #c8b89a · 크림 앞치마 #efe3c8 + 살구 띠·주머니 #e39a8c · 높은 자루 눈) */
  function buildCrab(expr) {
    var g = new THREE.Group();
    var ink = 0x5d4f38;
    var mBody = matClay(0xc8b89a, { rough: 0.84 });
    var mRim = matClay(0xaa997c, { rough: 0.84 });
    /* 인게임 VC.cream (#efe3c8) + VC.dusk (#e39a8c) 앞치마 100% 일치! */
    var mApron = matClay(0xefe3c8, { rough: 0.86 });
    var mDusk = matClay(0xe39a8c, { rough: 0.84 });

    /* 넓고 둥근 게 등딱지 얼굴 클로즈업 */
    var shell = new THREE.Mesh(new THREE.SphereGeometry(0.46, 38, 26), mBody);
    shell.scale.set(1.22, 0.78, 0.86); shell.position.set(0, -0.05, 0);
    addRim(shell, 0.016, ink); g.add(shell);

    /* 앞 가장자리 톱니 혹 5개 (VB.crab) */
    for (var i = -2; i <= 2; i++) {
      var bump = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 10), mBody);
      bump.position.set(i * 0.14, 0.19 - Math.abs(i) * 0.025, 0.28 - Math.abs(i) * 0.04);
      g.add(bump);
    }

    /* 아래 턱 밑에 인게임 크림 앞치마 + 살구 띠·주머니 윗부분이 살짝 보이게 */
    var apron = makeRoundedBlock(0.56, 0.24, 0.08, 0.036, mApron, 3);
    apron.position.set(0, -0.37, 0.30); addRim(apron, 0.011, 0x86745a); g.add(apron);
    var band = makeRoundedBlock(0.58, 0.055, 0.085, 0.020, mDusk, 3);
    band.position.set(0, -0.27, 0.31); g.add(band);
    var pocket = makeRoundedBlock(0.22, 0.12, 0.04, 0.020, mDusk, 3);
    pocket.position.set(0, -0.38, 0.34); g.add(pocket);

    /* 위로 높이 솟은 자루 눈 */
    var stalkLift = expr === 'wow' ? 0.04 : expr === 'happy' ? 0.02 : expr === 'shy' ? -0.03 : 0;
    [-1, 1].forEach(function (dir) {
      var stk = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.050, 0.24, 16), mBody);
      stk.position.set(dir * 0.22, 0.25 + stalkLift * 0.5, 0.20);
      stk.rotation.z = dir * -0.10;
      addRim(stk, 0.011, ink); g.add(stk);
    });

    g.add(buildEyePair({
      expr: expr, sep: 0.24, y: 0.36 + stalkLift, z: 0.25, sz: 0.092,
      style: 'bead', stalkBulbHex: 0xd8cab0, inkCol: ink, noCheeks: true, mouthY: -0.06, mouthZ: 0.42
    }));
    var mChk = matClay(0xe28d7a, { rough: 0.88 });
    [-0.27, 0.27].forEach(function (cx) {
      var ch = new THREE.Mesh(new THREE.SphereGeometry(expr === 'shy' ? 0.072 : 0.050, 16, 12), mChk);
      ch.scale.set(1.30, 0.62, 0.34); ch.position.set(cx, -0.01, 0.39); g.add(ch);
    });

    applyPose(g, expr, [0.04, -0.08, 0]);
    return g;
  }

  /* 6. 몽돌 (sleep-3 · 덤보문어 · #8898b0 · 위로 솟은 귀 지느러미 · 넓은 점 눈 · 모자 없음) */
  function buildDumbo(expr) {
    var g = new THREE.Group();
    var ink = 0x3c4a60;
    var mBody = matClay(0xffffff, { map: texDumboPebble(), rough: 0.86 });
    var mEar = matClay(0xa2b2ca, { rough: 0.86 });

    /* 둥근 종 모양 덤보문어 얼굴 클로즈업 (과한 광택 제거!) */
    var prof = new THREE.SplineCurve([
      new THREE.Vector2(0.0, -0.44), new THREE.Vector2(0.50, -0.42),
      new THREE.Vector2(0.51, -0.18), new THREE.Vector2(0.49, 0.12),
      new THREE.Vector2(0.42, 0.36), new THREE.Vector2(0.24, 0.49), new THREE.Vector2(0.0, 0.52)
    ]).getPoints(24);
    var bell = new THREE.Mesh(new THREE.LatheGeometry(prof, 44), mBody);
    bell.position.set(0, -0.04, 0); addRim(bell, 0.016, ink); g.add(bell);

    /* 인게임 VB.dumbo 그대로: 위로 쫑긋 솟은 귀 지느러미! */
    [-1, 1].forEach(function (dir) {
      var ear = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 18), mEar);
      ear.scale.set(1.24, 0.48, 0.64);
      var flap = expr === 'happy' ? 0.72 : expr === 'wow' ? 0.86 : expr === 'shy' ? 0.22 : 0.56;
      ear.position.set(dir * 0.45, 0.24 + flap * 0.12, -0.02);
      ear.rotation.set(0.06, dir * -0.14, dir * flap);
      addRim(ear, 0.013, ink); g.add(ear);
    });

    g.add(buildEyePair({ expr: expr, sep: 0.24, y: 0.02, z: 0.45, sz: 0.088, style: 'dot', inkCol: ink, mouthY: -0.14, mouthZ: 0.48 }));
    applyPose(g, expr, [0.04, -0.08, 0]);
    return g;
  }

  /* 7. 뱃고동 (sleep-4 · 문어 · #d0a0a0 · 두 겹 밀짚 밧줄 + 왼쪽 매듭 · 눈 혹 + 금빛 가로 막대 눈) */
  function buildOctopusBig(expr) {
    var g = new THREE.Group();
    var ink = 0x5c3638;
    var mBody = matClay(0xd0a0a0, { rough: 0.84 });
    var mRope1 = matClay(0xffffff, { map: texRope(), rough: 0.86 });
    var mRope2 = matClay(0x9e7838, { rough: 0.88 });

    /* 앞머리 + 뒤로 부드럽게 솟은 몸통 주머니 일체형 클로즈업 */
    var prof = new THREE.SplineCurve([
      new THREE.Vector2(0.0, -0.44), new THREE.Vector2(0.44, -0.36),
      new THREE.Vector2(0.50, -0.10), new THREE.Vector2(0.47, 0.16),
      new THREE.Vector2(0.41, 0.40), new THREE.Vector2(0.26, 0.56), new THREE.Vector2(0.0, 0.60)
    ]).getPoints(26);
    var body = new THREE.Mesh(new THREE.LatheGeometry(prof, 44), mBody);
    body.scale.set(1.02, 1.0, 0.94); body.position.set(0, -0.06, 0);
    addRim(body, 0.016, ink); g.add(body);

    /* 인게임 VB.octopus 눈 혹(eyebrow bumps) */
    [-1, 1].forEach(function (dir) {
      var brow = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 14), mBody);
      brow.position.set(dir * 0.21, 0.11, 0.34);
      g.add(brow);
    });

    /* 인게임 vilHatParts('rope') 그대로: 두 겹 밀짚 밧줄 + 왼쪽(화면 좌측) 매듭과 늘어진 끝! */
    var band1 = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.056, 14, 38), mRope1);
    band1.rotation.x = Math.PI / 2 - 0.10; band1.position.set(0, 0.21, 0.01);
    addRim(band1, 0.012, 0x563c18); g.add(band1);
    var band2 = new THREE.Mesh(new THREE.TorusGeometry(0.40, 0.048, 14, 36), mRope2);
    band2.rotation.set(Math.PI / 2 - 0.06, 0.05, 0.04); band2.position.set(0, 0.30, 0.0);
    addRim(band2, 0.011, 0x4c3414); g.add(band2);
    var knot = new THREE.Mesh(new THREE.SphereGeometry(0.098, 16, 12), mRope1);
    knot.scale.set(1.1, 0.92, 0.92); knot.position.set(-0.44, 0.24, 0.12);
    addRim(knot, 0.011, 0x563c18); g.add(knot);
    var tailCrv = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.45, 0.22, 0.12),
      new THREE.Vector3(-0.50, 0.08, 0.15),
      new THREE.Vector3(-0.53, -0.04, 0.14)
    ]);
    g.add(makeTaperedTube(tailCrv, 10, 10, 0.042, 0.028, mRope2));

    g.add(buildEyePair({ expr: expr, sep: 0.21, y: 0.02, z: 0.46, sz: 0.100, style: 'amberBar', inkCol: ink, mouthY: -0.18, mouthZ: 0.48 }));
    applyPose(g, expr, [0.04, 0.10, 0]);
    return g;
  }

  /* 8. 소라 (stylist · 소라게 · #c75c7a · 크림+분홍 소라껍데기 + 정수리 세로 빗 3개 · 자루 눈) */
  function buildHermit(expr) {
    var g = new THREE.Group();
    var ink = 0x5e2436;
    var mBody = matClay(0xc75c7a, { rough: 0.82 });
    var mDark = matClay(0x9a405a, { rough: 0.84 });
    var mShell = matClay(0xffffff, { map: texHermitShell(), rough: 0.80 });

    /* 뒤쪽 4단 나선 소라 껍데기 (크림 + 분홍 줄무늬, 얼굴 뒤를 아늑하게 감쌈) */
    var conchProf = new THREE.SplineCurve([
      new THREE.Vector2(0.0, -0.44), new THREE.Vector2(0.42, -0.40),
      new THREE.Vector2(0.48, -0.22), new THREE.Vector2(0.40, -0.08),
      new THREE.Vector2(0.38, 0.06), new THREE.Vector2(0.30, 0.18),
      new THREE.Vector2(0.28, 0.28), new THREE.Vector2(0.18, 0.38),
      new THREE.Vector2(0.08, 0.48), new THREE.Vector2(0.0, 0.52)
    ]).getPoints(30);
    var conch = new THREE.Mesh(new THREE.LatheGeometry(conchProf, 38), mShell);
    conch.position.set(-0.22, 0.14, -0.26);
    conch.rotation.set(-0.18, 0.10, 0.44);
    addRim(conch, 0.015, 0x6e3246); g.add(conch);

    /* 장미빛 분홍(#c75c7a) 둥근 얼굴 클로즈업 */
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.40, 36, 26), mBody);
    head.scale.set(1.04, 0.94, 0.92); head.position.set(0.04, -0.10, 0.12);
    addRim(head, 0.015, ink); g.add(head);

    /* 자루 눈 */
    var stalkLift = expr === 'wow' ? 0.04 : expr === 'happy' ? 0.02 : expr === 'shy' ? -0.02 : 0;
    [-1, 1].forEach(function (dir) {
      var stk = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.048, 0.24, 16), mBody);
      stk.position.set(0.04 + dir * 0.18, 0.20 + stalkLift * 0.5, 0.28);
      stk.rotation.set(0.22, 0, dir * -0.14);
      addRim(stk, 0.011, ink); g.add(stk);
    });

    /* 인게임 vilHatParts('combs') 그대로: 크림(#efe3c8) · 하늘(#9fc7e8) · 민트(#8fd0a4) 세로 빗 셋! */
    var combCols = [0xefe3c8, 0x9fc7e8, 0x8fd0a4];
    var combInks = [0x786448, 0x3b5c78, 0x326444];
    var combAngs = [0.34, 0.0, -0.34];
    combCols.forEach(function (col, idx) {
      var cG = new THREE.Group();
      var mC = matClay(col, { rough: 0.78 });
      /* 세로로 선 빗 (볏처럼 꽂힘) */
      var body = makeRoundedBlock(0.11, 0.34, 0.044, 0.024, mC, 3);
      addRim(body, 0.010, combInks[idx]); cG.add(body);
      for (var t = -1; t <= 1; t++) {
        var notch = makeRoundedBlock(0.026, 0.08, 0.048, 0.008, matClay(combInks[idx], { rough: 0.85 }), 2);
        notch.position.set(0.045, t * 0.075, 0);
        cG.add(notch);
      }
      cG.position.set(0.04 + (idx - 1) * 0.18, 0.44 + (idx === 1 ? 0.05 : 0), -0.02 - idx * 0.04);
      cG.rotation.z = combAngs[idx];
      g.add(cG);
    });

    g.add(buildEyePair({
      expr: expr, sep: 0.20, y: 0.31 + stalkLift, z: 0.34, sz: 0.088,
      style: 'bead', stalkBulbHex: 0xdc7e98, inkCol: ink, noCheeks: true, mouthY: -0.08, mouthZ: 0.47
    }));
    var mChk = matClay(0xf092a8, { rough: 0.88 });
    [-0.18, 0.26].forEach(function (cx) {
      var ch = new THREE.Mesh(new THREE.SphereGeometry(expr === 'shy' ? 0.070 : 0.048, 16, 12), mChk);
      ch.scale.set(1.24, 0.62, 0.34); ch.position.set(cx, -0.04, 0.45); g.add(ch);
    });

    applyPose(g, expr, [0.04, -0.10, 0]);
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

  /* 인게임 낮 조명과 결을 맞춘 차분하고 깊이감 있는 스튜디오 라이팅 (하얗게 뜨지 않고 원색 그대로 표현) */
  function addStudioLights(sc) {
    sc.add(new THREE.HemisphereLight(0xf6efe2, 0x6b523c, 0.64));
    var key = new THREE.DirectionalLight(0xfff0d4, 0.62);
    key.position.set(2.2, 3.0, 3.2);
    sc.add(key);
    var fill = new THREE.DirectionalLight(0xc8dcf0, 0.18);
    fill.position.set(-2.2, 0.4, 2.4);
    sc.add(fill);
    var rim = new THREE.DirectionalLight(0xffdca6, 0.16);
    rim.position.set(-2.0, 1.8, -2.4);
    sc.add(rim);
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
      ren.toneMappingExposure = 0.72;
    }

    var sc = new THREE.Scene();
    addStudioLights(sc);
    /* 얼굴·표정 클로즈업 전용 프레이밍 (전신 원거리 z=3.38 → 여백 있는 바스트 클로즈업 z=2.66) */
    var cam = new THREE.PerspectiveCamera(26, 1, 0.1, 20);
    cam.position.set(0, 0.14, 2.66);
    cam.lookAt(0, 0.05, 0);

    var out = {};
    var ids = Object.keys(BUILDERS);
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i];
      out[id] = {};
      for (var j = 0; j < EXPRS.length; j++) {
        var ex = EXPRS[j];
        var root = new THREE.Group();
        root.add(BUILDERS[id](ex));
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
