export function createWolf(parent){
  /* Materials */
  var cloth = new THREE.MeshStandardMaterial({ color: 0x1c2a3c, roughness: 0.85 });
  var vestM = new THREE.MeshStandardMaterial({ color: 0x121a25, roughness: 0.75 });
  var trouser = new THREE.MeshStandardMaterial({ color: 0x182433, roughness: 0.9 });
  var leather = new THREE.MeshStandardMaterial({ color: 0x0d0f12, roughness: 0.4, metalness: 0.1 });
  var glove = new THREE.MeshStandardMaterial({ color: 0x17191c, roughness: 0.6 });
  var gold = new THREE.MeshStandardMaterial({ color: 0xd2a63a, roughness: 0.38, metalness: 0.45 });
  var teal = new THREE.MeshStandardMaterial({ color: 0x14808a, roughness: 0.6 });
  var furGrey = new THREE.MeshStandardMaterial({ color: 0x6f757b, roughness: 1 });
  var furWhite = new THREE.MeshStandardMaterial({ color: 0xe9e8e3, roughness: 1 });
  var black = new THREE.MeshStandardMaterial({ color: 0x0b0c0e, roughness: 0.35 });
  var steel = new THREE.MeshStandardMaterial({ color: 0x8a949c, roughness: 0.4, metalness: 0.5 });

  /* Helpers */
  function mk(geo, mat, x, y, z) {
    var m = new THREE.Mesh(geo, mat);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }
  function ell(r, sx, sy, sz, mat, x, y, z) {
    var m = mk(new THREE.SphereGeometry(r, 32, 24), mat, x, y, z);
    m.scale.set(sx, sy, sz);
    return m;
  }
  function cyl(rt, rb, h, mat, x, y, z, seg) {
    return mk(new THREE.CylinderGeometry(rt, rb, h, seg || 32), mat, x, y, z);
  }
  function box(w, h, d, mat, x, y, z) {
    return mk(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
  }

  /* Head texture: badger face stripes */
  function furTexture() {
    var W = 1024, H = 512, c = document.createElement('canvas');
    c.width = W; c.height = H;
    var g = c.getContext('2d');
    g.fillStyle = '#6f757b'; g.fillRect(0, 0, W, H);
    var cx = W * 0.25;
    g.fillStyle = '#ecebe6';
    g.beginPath(); g.ellipse(cx, H * 0.5, W * 0.118, H * 0.43, 0, 0, Math.PI * 2); g.fill();
    g.fillRect(cx - W * 0.045, 0, W * 0.09, H * 0.38);
    g.strokeStyle = '#14161a'; g.lineCap = 'round'; g.lineWidth = H * 0.1;
    [-1, 1].forEach(function (s) {
      g.beginPath();
      g.moveTo(cx + s * W * 0.066, H * 0.6);
      g.quadraticCurveTo(cx + s * W * 0.075, H * 0.46, cx + s * W * 0.15, H * 0.4);
      g.quadraticCurveTo(cx + s * W * 0.2, H * 0.37, cx + s * W * 0.25, H * 0.3);
      g.stroke();
    });
    for (var i = 0; i < 5000; i++) {
      var x = Math.random() * W, y = Math.random() * H;
      g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)';
      g.fillRect(x, y, 2, 6);
    }
    var t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 4;
    return t;
  }
  function plateTexture(text) {
    var c = document.createElement('canvas'); c.width = 256; c.height = 64;
    var g = c.getContext('2d');
    g.fillStyle = '#c9ccd1'; g.fillRect(0, 0, 256, 64);
    g.fillStyle = '#12161a'; g.font = '700 38px Arial, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 128, 34);
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }

  /* Character */
  var hero = new THREE.Group();
  

  /* Legs and boots */
  [-1, 1].forEach(function (s) {
    var x = s * 0.2;
    hero.add(cyl(0.14, 0.115, 0.82, trouser, x, 0.6, 0));
    hero.add(cyl(0.125, 0.135, 0.12, trouser, x, 0.24, 0.0));
    hero.add(ell(0.16, 1, 0.62, 1.9, leather, x, 0.1, 0.1));
    hero.add(box(0.05, 0.07, 0.02, gold, x * 1.0, 0.62, 0.15)); /* trouser seam tab */
  });

  /* Hips and belt */
  var hips = cyl(0.37, 0.4, 0.3, trouser, 0, 1.0, 0); hips.scale.z = 0.72; hero.add(hips);
  var belt = cyl(0.395, 0.395, 0.1, leather, 0, 1.15, 0); belt.scale.z = 0.73; hero.add(belt);
  hero.add(box(0.1, 0.08, 0.03, gold, 0, 1.15, 0.3));
  hero.add(box(0.13, 0.14, 0.08, leather, 0.3, 1.1, 0.12));  /* pouch */
  hero.add(box(0.13, 0.14, 0.08, leather, -0.3, 1.1, 0.12));
  var radio = box(0.09, 0.2, 0.06, black, 0.4, 1.1, -0.02);  /* radio on left hip */
  hero.add(radio);
  hero.add(cyl(0.008, 0.008, 0.12, black, 0.4, 1.28, -0.02, 8));

  /* Torso */
  var torso = new THREE.Group();
  torso.position.y = 0;
  hero.add(torso);
  var trunk = cyl(0.44, 0.37, 0.7, cloth, 0, 1.47, 0); trunk.scale.z = 0.7; torso.add(trunk);
  torso.add(ell(0.46, 1, 0.62, 0.7, cloth, 0, 1.7, 0));
  var vest = box(0.64, 0.56, 0.13, vestM, 0, 1.56, 0.25); torso.add(vest);
  torso.add(box(0.2, 0.14, 0.07, vestM, -0.15, 1.38, 0.32));
  torso.add(box(0.2, 0.14, 0.07, vestM, 0.15, 1.38, 0.32));
  var back = box(0.62, 0.62, 0.12, vestM, 0, 1.55, -0.24); torso.add(back);
  [-1, 1].forEach(function (s) { torso.add(box(0.14, 0.05, 0.4, vestM, s * 0.3, 1.82, 0.0)); });

  /* Chest badge and name plate */
  var sh = new THREE.Shape();
  sh.moveTo(-0.075, 0.1); sh.lineTo(0.075, 0.1); sh.lineTo(0.075, -0.01);
  sh.quadraticCurveTo(0.07, -0.08, 0, -0.12);
  sh.quadraticCurveTo(-0.07, -0.08, -0.075, -0.01); sh.lineTo(-0.075, 0.1);
  var badge = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.018, bevelEnabled: false }), gold);
  badge.position.set(0.18, 1.7, 0.315); badge.castShadow = true; torso.add(badge);
  var star = cyl(0.03, 0.03, 0.01, teal, 0.18, 1.71, 0.337, 6); star.rotation.x = Math.PI / 2; torso.add(star);
  var plate = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.012),
    new THREE.MeshStandardMaterial({ map: plateTexture('BROCK'), roughness: 0.5 }));
  plate.position.set(-0.17, 1.72, 0.318); torso.add(plate);

  /* Collar and neck */
  hero.add(cyl(0.17, 0.2, 0.18, furGrey, 0, 1.93, 0));
  var collar = cyl(0.23, 0.26, 0.1, cloth, 0, 1.87, 0.0); collar.scale.z = 0.9; hero.add(collar);

  /* Arms */
  function makeArm(side, upperTilt, foreBend) {
    var g = new THREE.Group();
    g.position.set(side * 0.53, 1.76, 0);
    g.add(ell(0.17, 1, 1, 1, cloth, 0, 0, 0));
    g.add(cyl(0.125, 0.105, 0.5, cloth, 0, -0.27, 0));
    var patch = cyl(0.06, 0.06, 0.012, teal, side * 0.123, -0.14, 0, 24);
    patch.rotation.z = Math.PI / 2; g.add(patch);
    g.add(ell(0.105, 1, 1, 1, cloth, 0, -0.5, 0));
    var f = new THREE.Group();
    f.position.set(0, -0.5, 0);
    f.add(cyl(0.1, 0.082, 0.44, cloth, 0, -0.22, 0));
    f.add(cyl(0.09, 0.09, 0.05, glove, 0, -0.41, 0));
    f.add(ell(0.095, 1, 1.1, 0.9, glove, 0, -0.48, 0));
    g.add(f);
    return { g: g, f: f };
  }
  var armL = makeArm(1, -0.12, -0.55);
  var armR = makeArm(-1, -0.2, -1.15);
  hero.add(armL.g); hero.add(armR.g);

  /* Rifle prop: simple stylized shapes, held at the ready across the chest */
  var gm = new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.5, metalness: 0.3 });
  var gp = new THREE.MeshStandardMaterial({ color: 0x2a2d31, roughness: 0.7 });
  function cylZ(r, len, mat, x, y, z) {
    var m = cyl(r, r, len, mat, x, y, z, 16); m.rotation.x = Math.PI / 2; return m;
  }
  var gun = new THREE.Group();
  /* Relaxed carry: right hand holds the grip, rifle hangs muzzle-down at the side */
  gun.rotation.set(1.35, 0.06, 0.05);
  var GRIP = new THREE.Vector3(0, -0.095, -0.03);
  var HAND_R = new THREE.Vector3(-0.6, 0.98, 0.1);
  gun.position.copy(HAND_R).sub(GRIP.clone().applyEuler(gun.rotation));
  var gunBaseY = gun.position.y;
  gun.add(box(0.05, 0.11, 0.14, gp, 0, -0.01, -0.16));          /* stock */
  gun.add(box(0.055, 0.12, 0.02, black, 0, -0.01, -0.235));     /* butt pad */
  gun.add(box(0.07, 0.1, 0.26, gm, 0, 0, 0.04));                /* receiver */
  gun.add(box(0.03, 0.015, 0.4, gm, 0, 0.058, 0.1));            /* top rail */
  gun.add(box(0.02, 0.03, 0.02, gm, 0, 0.08, -0.04));           /* rear sight */
  gun.add(box(0.012, 0.04, 0.012, gm, 0, 0.085, 0.5));          /* front sight */
  gun.add(box(0.065, 0.075, 0.28, gp, 0, -0.005, 0.31));        /* handguard */
  gun.add(cylZ(0.013, 0.3, gm, 0, 0.005, 0.6));                 /* barrel */
  gun.add(cylZ(0.02, 0.07, black, 0, 0.005, 0.74));             /* muzzle device */
  var grip = box(0.04, 0.11, 0.05, gp, 0, -0.1, -0.03); grip.rotation.x = 0.3; gun.add(grip);
  var mag = box(0.04, 0.13, 0.06, gm, 0, -0.115, 0.09); mag.rotation.x = -0.15; gun.add(mag);
  hero.add(gun);

  /* Two-bone arm solver: places each hand on the rifle */
  var L1 = 0.5, L2 = 0.48, DOWN = new THREE.Vector3(0, -1, 0);
  function solveArm(arm, poleDir, target) {
    var S = arm.g.position.clone();
    var d = target.clone().sub(S);
    var dist = Math.min(Math.max(d.length(), 0.2), L1 + L2 - 0.004);
    var u = d.normalize();
    var a = (L1 * L1 - L2 * L2 + dist * dist) / (2 * dist);
    var h = Math.sqrt(Math.max(L1 * L1 - a * a, 0));
    var pole = poleDir.clone();
    pole.sub(u.clone().multiplyScalar(pole.dot(u))).normalize();
    var E = S.clone().add(u.clone().multiplyScalar(a)).add(pole.multiplyScalar(h));
    var T = S.clone().add(u.clone().multiplyScalar(dist));
    var qU = new THREE.Quaternion().setFromUnitVectors(DOWN, E.clone().sub(S).normalize());
    var qF = new THREE.Quaternion().setFromUnitVectors(DOWN, T.clone().sub(E).normalize());
    arm.g.quaternion.copy(qU);
    arm.f.quaternion.copy(qU.clone().invert().multiply(qF));
  }
  function poseArms() {
    gun.updateMatrixWorld(true);
    solveArm(armR, new THREE.Vector3(-0.5, -0.4, -0.5), gun.localToWorld(GRIP.clone()));
    solveArm(armL, new THREE.Vector3(1, -0.3, -0.6), new THREE.Vector3(0.36, 1.13, 0.2)); /* hand resting on belt */
  }
  poseArms();

  /* Head */
  var headRig = new THREE.Group();
  headRig.position.set(0, 2.18, 0.02);
  hero.add(headRig);
  var head = new THREE.Group();   /* badger head */
  headRig.add(head);
  var skullMat = new THREE.MeshStandardMaterial({ map: furTexture(), roughness: 1 });
  var skull = ell(0.38, 1, 0.92, 1.05, skullMat, 0, 0, 0);
  head.add(skull);
  head.add(ell(0.2, 0.85, 0.68, 1.3, furWhite, 0, -0.1, 0.34));          /* snout */
  head.add(ell(0.065, 1.3, 0.9, 1, black, 0, -0.05, 0.63));              /* nose */
  head.add(box(0.012, 0.07, 0.01, black, 0, -0.13, 0.62));               /* nose line */
  head.add(ell(0.13, 1.05, 0.38, 1.1, black, 0, -0.2, 0.46));            /* mouth shadow */
  head.children[head.children.length - 1].scale.set(0.8, 0.07, 0.9);
  [-1, 1].forEach(function (s) {
    head.add(ell(0.05, 1, 1, 0.8, black, s * 0.14, 0.07, 0.345));         /* eye */
    head.add(ell(0.014, 1, 1, 1, furWhite, s * 0.125, 0.09, 0.385));      /* eye glint */
    var brow = box(0.14, 0.035, 0.07, black, s * 0.15, 0.15, 0.33);
    brow.rotation.z = s * -0.28; brow.rotation.y = s * 0.35; head.add(brow);
    head.add(ell(0.1, 1, 1.05, 0.5, furGrey, s * 0.27, 0.3, -0.04));      /* ear */
    head.add(ell(0.062, 1, 1.05, 0.5, black, s * 0.272, 0.298, -0.015));
    head.children[head.children.length - 1].position.z = -0.0;
    head.add(ell(0.05, 1, 1.4, 0.8, furWhite, s * 0.285, 0.355, -0.05));  /* ear tip */
    var mic = cyl(0.012, 0.012, 0.14, black, s * 0.36, -0.04, 0.07, 8);   /* headset boom */
    mic.rotation.z = s * 0.1; head.add(mic);
  });

  /* Wolf head */
  function wolfTexture() {
    var W = 1024, H = 512, c = document.createElement('canvas');
    c.width = W; c.height = H;
    var g = c.getContext('2d');
    var grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#454b52'); grad.addColorStop(0.45, '#6d747b'); grad.addColorStop(1, '#8f969c');
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    var cx = W * 0.25;
    g.fillStyle = '#dfe2e3';
    g.beginPath(); g.ellipse(cx, H * 0.62, W * 0.12, H * 0.3, 0, 0, Math.PI * 2); g.fill();
    [-1, 1].forEach(function (s) {
      g.beginPath(); g.ellipse(cx + s * W * 0.1, H * 0.66, W * 0.05, H * 0.2, s * 0.3, 0, Math.PI * 2); g.fill();
    });
    g.fillStyle = 'rgba(30,34,38,0.55)';
    g.beginPath(); g.ellipse(cx, H * 0.34, W * 0.08, H * 0.12, 0, 0, Math.PI * 2); g.fill();
    for (var i = 0; i < 6000; i++) {
      g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.09)';
      g.fillRect(Math.random() * W, Math.random() * H, 2, 7);
    }
    var t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    return t;
  }
  var wolfHead = new THREE.Group();
  headRig.add(wolfHead);
  var wolfFur = new THREE.MeshStandardMaterial({ color: 0x5d646b, roughness: 1 });
  var wolfLight = new THREE.MeshStandardMaterial({ color: 0xdadddf, roughness: 1 });
  var wolfInner = new THREE.MeshStandardMaterial({ color: 0x3b3033, roughness: 1 });
  var glass = new THREE.MeshStandardMaterial({ color: 0x08090b, roughness: 0.12, metalness: 0.6 });
  wolfHead.add(ell(0.36, 1, 0.92, 1, new THREE.MeshStandardMaterial({ map: wolfTexture(), roughness: 1 }), 0, 0, 0));
  wolfHead.add(ell(0.2, 0.8, 0.7, 1.7, wolfLight, 0, -0.1, 0.4));          /* long snout */
  wolfHead.add(ell(0.15, 0.8, 0.35, 1.4, wolfLight, 0, -0.2, 0.35));        /* lower jaw */
  wolfHead.add(ell(0.055, 1.3, 0.9, 1, black, 0, -0.04, 0.76));            /* nose */
  wolfHead.add(box(0.012, 0.01, 0.3, black, 0, -0.165, 0.5));              /* mouth line */
  wolfHead.add(ell(0.3, 1, 0.4, 0.95, wolfLight, 0, -0.25, -0.02));        /* neck ruff */
  [-1, 1].forEach(function (s) {
    wolfHead.add(ell(0.12, 0.7, 0.6, 1.2, wolfLight, s * 0.3, -0.14, 0.05)); /* cheek fur */
    var ear = mk(new THREE.ConeGeometry(0.115, 0.34, 4), wolfFur, s * 0.2, 0.44, -0.05);
    ear.scale.z = 0.5; ear.rotation.set(-0.15, 0, -s * 0.22); wolfHead.add(ear);
    var inner = mk(new THREE.ConeGeometry(0.07, 0.24, 4), wolfInner, s * 0.2, 0.42, -0.02);
    inner.scale.z = 0.4; inner.rotation.set(-0.15, 0, -s * 0.22); wolfHead.add(inner);
    wolfHead.add(ell(0.1, 1.2, 0.9, 0.3, glass, s * 0.14, 0.09, 0.335));   /* sunglass lens */
    var temple = box(0.012, 0.014, 0.24, black, s * 0.31, 0.1, 0.2);
    temple.rotation.y = s * 0.15; wolfHead.add(temple);
  });
  wolfHead.add(box(0.07, 0.018, 0.02, black, 0, 0.11, 0.35));              /* glasses bridge */
  wolfHead.add(box(0.32, 0.016, 0.02, black, 0, 0.16, 0.34));              /* glasses brow bar */
  wolfHead.visible = false;


head.visible=false;wolfHead.visible=true;plate.material.map=plateTexture("VARGA");cloth.color.setHex(0x34373d);

parent.add(hero);return {root:hero,head:headRig,body:torso,arms:[armL.g,armR.g]};
}
