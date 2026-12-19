import * as THREE from 'three';
import { makeStyledMaterial } from '../engine/scene.js';

/**
 * Detailed WWII Soviet KV-2 heavy tank commanded by an expressive
 * Jellycat Bashful Fox peeking out of the open cupola hatch.
 *
 * Coordinate convention: Forward is +Z (local), turret rotates around Y.
 */
export class KV2FoxTank {
  constructor() {
    this.root = new THREE.Group();
    this.hullTilt = new THREE.Group(); // Rocks on acceleration, braking & 152mm blasts
    this.root.add(this.hullTilt);

    this.turretYaw = 0; // Local yaw relative to hull
    this.barrelRecoil = 0;
    this.pitchVel = 0;
    this.pitchAngle = 0;
    this.rollVel = 0;
    this.rollAngle = 0;
    this.wheelSpin = 0;

    // Fox animation state
    this.foxMood = 'idle'; // 'idle' | 'fire' | 'happy' | 'duck'
    this.foxMoodTimer = 0;
    this.animClock = 0;
    this.damageFlash = 0;
    this.ricochetFlash = 0;

    this.wheels = [];
    this.flashMaterials = [];

    this._buildHull();
    this._buildTurret();
    this._buildBashfulFox();
    this._buildShieldBubble();
  }

  _trackFlash(mat) {
    this.flashMaterials.push({ mat, origEmissive: mat.emissive.clone() });
    return mat;
  }

  _buildHull() {
    const oliveDark = this._trackFlash(makeStyledMaterial(0x414f32, { roughness: 0.78, metalness: 0.18 }));
    const oliveMain = this._trackFlash(makeStyledMaterial(0x54663f, { roughness: 0.72, metalness: 0.16 }));
    const oliveTrim = this._trackFlash(makeStyledMaterial(0x667b4d, { roughness: 0.68, metalness: 0.15 }));
    const trackMat = makeStyledMaterial(0x252422, { roughness: 0.92, metalness: 0.28 });
    const trackPadMat = makeStyledMaterial(0x363430, { roughness: 0.88, metalness: 0.35 });
    const steelMat = makeStyledMaterial(0x3a3f38, { roughness: 0.58, metalness: 0.48 });
    const rustMat = makeStyledMaterial(0x7c4b2b, { roughness: 0.82, metalness: 0.28 });
    const tarpMat = makeStyledMaterial(0x7d7052, { roughness: 0.92, metalness: 0.02 });
    const grilleDark = makeStyledMaterial(0x232820, { roughness: 0.9, metalness: 0.25 });

    // Lower armored KV hull tub (vertical sides, flat bottom)
    const lowerHull = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.72, 4.32), oliveDark);
    lowerHull.position.set(0, 0.68, -0.02);
    lowerHull.castShadow = true;
    lowerHull.receiveShadow = true;
    this.hullTilt.add(lowerHull);

    // =========================================================================
    // 1. AUTHENTIC KV "STEP" FRONTAL ARMOR (NO continuous T-34/IS slope!)
    //    Lower nose -> gently sloped upper front shelf -> sharp vertical driver plate
    // =========================================================================
    // Lower front glacis plate (slopes downward-inward under the nose)
    const lowerNose = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.46, 0.58), oliveDark);
    lowerNose.position.set(0, 0.58, 2.24);
    lowerNose.rotation.x = -0.48;
    lowerNose.castShadow = true;
    this.hullTilt.add(lowerNose);

    // Front horizontal-ish "step" glacis shelf (gently angled ~14 deg forward of driver wall)
    const frontStepShelf = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.24, 1.06), oliveTrim);
    frontStepShelf.position.set(0, 0.96, 1.88);
    frontStepShelf.rotation.x = 0.22;
    frontStepShelf.castShadow = true;
    frontStepShelf.receiveShadow = true;
    this.hullTilt.add(frontStepShelf);

    // Sharp vertical (near-90°) driver's armor wall stepping UP from the shelf!
    const driverStepWall = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.54, 0.22), oliveMain);
    driverStepWall.position.set(0, 1.24, 1.38);
    driverStepWall.rotation.x = 0.08; // Nearly vertical classic KV step!
    driverStepWall.castShadow = true;
    driverStepWall.receiveShadow = true;
    this.hullTilt.add(driverStepWall);

    // Main flat horizontal upper fighting-compartment hull deck behind the vertical step
    const upperHullDeck = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.48, 2.55), oliveMain);
    upperHullDeck.position.set(0, 1.24, 0.14);
    upperHullDeck.castShadow = true;
    upperHullDeck.receiveShadow = true;
    this.hullTilt.add(upperHullDeck);

    // Circular driver's roof hatch on the upper-left deck just behind the step
    const driverHatch = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.29, 0.08, 14), oliveDark);
    driverHatch.position.set(-0.62, 1.5, 1.08);
    this.hullTilt.add(driverHatch);

    // Driver armored visor slit & bow DT machine gun ball mount RIGHT ON the vertical step plate
    const visorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.18), oliveDark);
    visorFrame.position.set(-0.18, 1.28, 1.48);
    this.hullTilt.add(visorFrame);

    const visorSlit = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.22), steelMat);
    visorSlit.position.set(-0.18, 1.28, 1.5);
    this.hullTilt.add(visorSlit);

    const mgBall = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), steelMat);
    mgBall.position.set(0.68, 1.24, 1.5);
    this.hullTilt.add(mgBall);

    const bowMg = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.46, 8), steelMat);
    bowMg.rotation.x = Math.PI / 2;
    bowMg.position.set(0.68, 1.24, 1.72);
    this.hullTilt.add(bowMg);

    // Bolted spare track links lying flat across the front step shelf
    for (let i = -2; i <= 2; i++) {
      const link = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.28), trackPadMat);
      link.position.set(i * 0.36, 1.07, 2.02);
      link.rotation.x = 0.22;
      this.hullTilt.add(link);
    }

    // Heavy front cast tow hooks & clevises on the nose step edge
    for (const side of [-0.95, 0.95]) {
      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.035, 6, 12), steelMat);
      hook.position.set(side, 0.86, 2.46);
      this.hullTilt.add(hook);

      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.24), oliveDark);
      bracket.position.set(side, 0.88, 2.34);
      this.hullTilt.add(bracket);
    }

    // Front headlamp mounted on the left front shelf (authentic KV position)
    const lampBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.26, 12), oliveDark);
    lampBody.rotation.x = Math.PI / 2;
    lampBody.position.set(-0.88, 1.24, 1.66);
    this.hullTilt.add(lampBody);

    const lampHood = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.15, 12, 1, true, -Math.PI * 0.5, Math.PI),
      oliveDark
    );
    lampHood.rotation.x = Math.PI / 2;
    lampHood.position.set(-0.88, 1.25, 1.78);
    this.hullTilt.add(lampHood);

    const lampLens = new THREE.Mesh(
      new THREE.CircleGeometry(0.12, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff5c0 })
    );
    lampLens.position.set(-0.88, 1.24, 1.8);
    this.hullTilt.add(lampLens);

    this.headlight = new THREE.SpotLight(0xfff0b8, 0, 28, Math.PI / 4.2, 0.65, 1.2);
    this.headlight.position.set(-0.88, 1.28, 1.85);
    this.headlight.target.position.set(-0.88, 0, 14);
    this.hullTilt.add(this.headlight);
    this.hullTilt.add(this.headlight.target);

    // =========================================================================
    // 3. AUTHENTIC KV-2 REAR ENGINE DECK (Two rounded housings + curved rear tail,
    //    NOT an IS-2 giant rectangular grate!)
    // =========================================================================
    // Rear engine bay lower deck base
    const rearEngineBase = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.42, 1.22), oliveDark);
    rearEngineBase.position.set(0, 1.18, -1.62);
    rearEngineBase.castShadow = true;
    rearEngineBase.receiveShadow = true;
    this.hullTilt.add(rearEngineBase);

    // Iconic curved/rounded KV upper rear transom plate wrapping smoothly down the tail
    const roundedTail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.38, 2.54, 18),
      oliveMain
    );
    roundedTail.rotation.z = Math.PI / 2;
    roundedTail.position.set(0, 1.0, -2.12);
    roundedTail.castShadow = true;
    roundedTail.receiveShadow = true;
    this.hullTilt.add(roundedTail);

    // TWO DISTINCT ROUNDED ENGINE DECK HOUSINGS (twin rounded radiator/transmission domes)
    for (const side of [-0.64, 0.64]) {
      // Rounded oval/pill armored cover
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.16, 18), oliveMain);
      pod.scale.set(1.0, 1.0, 1.24);
      pod.position.set(side, 1.44, -1.66);
      pod.castShadow = true;
      pod.receiveShadow = true;
      this.hullTilt.add(pod);

      // Gentle rounded top dome cap
      const domeCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.44, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.48),
        oliveTrim
      );
      domeCap.scale.set(1.0, 0.18, 1.22);
      domeCap.position.set(side, 1.5, -1.66);
      this.hullTilt.add(domeCap);

      // Dark circular ventilation ring sitting cleanly on top of each rounded housing
      const ventRing = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.34, 18), grilleDark);
      ventRing.rotation.x = -Math.PI / 2;
      ventRing.scale.set(1.0, 1.2, 1.0);
      ventRing.position.set(side, 1.585, -1.66);
      this.hullTilt.add(ventRing);

      // Rear armored fish-tail exhaust pipe tucked beside each rounded deck cover
      const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.52, 10), rustMat);
      exhaust.rotation.x = Math.PI / 2 + 0.18;
      exhaust.position.set(side * 1.42, 1.42, -1.86);
      this.hullTilt.add(exhaust);

      // Rear tow clevis eyes
      const rearHook = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.032, 6, 12), steelMat);
      rearHook.position.set(side * 1.38, 0.84, -2.42);
      this.hullTilt.add(rearHook);
    }

    // Center spine rib between the two rounded engine deck covers
    const centerSpine = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.96), oliveDark);
    centerSpine.position.set(0, 1.43, -1.66);
    this.hullTilt.add(centerSpine);

    // Heavy armored fenders, toolboxes, KV suspension, 6 road wheels, 3 return rollers & tracks
    for (const side of [-1, 1]) {
      const fender = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.14, 4.78), oliveTrim);
      fender.position.set(side * 1.49, 1.18, 0);
      fender.castShadow = true;
      fender.receiveShadow = true;
      this.hullTilt.add(fender);

      // Fender support brackets
      for (const bz of [-1.8, -0.6, 0.6, 1.8]) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.1), oliveDark);
        strut.position.set(side * 1.46, 1.08, bz);
        this.hullTilt.add(strut);
      }

      // Sloped front & rear mudguards
      const frontMud = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.1, 0.52), oliveDark);
      frontMud.position.set(side * 1.49, 1.05, 2.48);
      frontMud.rotation.x = 0.55;
      this.hullTilt.add(frontMud);

      const rearMud = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.1, 0.45), oliveDark);
      rearMud.position.set(side * 1.49, 1.06, -2.44);
      rearMud.rotation.x = -0.45;
      this.hullTilt.add(rearMud);

      // Track belt & ribbed tread cleats
      const trackBelt = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.92, 4.62), trackMat);
      trackBelt.position.set(side * 1.47, 0.54, 0);
      trackBelt.castShadow = true;
      trackBelt.receiveShadow = true;
      this.hullTilt.add(trackBelt);

      for (let g = -2.1; g <= 2.1; g += 0.42) {
        const cleat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.14), trackPadMat);
        cleat.position.set(side * 1.47, 1.01, g);
        this.hullTilt.add(cleat);
      }

      // 6 detailed KV cast road wheels with raised outer rim & hub bar
      for (let w = 0; w < 6; w++) {
        const wheelGroup = new THREE.Group();
        const wz = -1.65 + w * 0.66;
        wheelGroup.position.set(side * 1.47, 0.36, wz);

        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.62, 14), steelMat);
        tire.rotation.z = Math.PI / 2;
        wheelGroup.add(tire);

        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.66, 12), oliveDark);
        rim.rotation.z = Math.PI / 2;
        wheelGroup.add(rim);

        const hubBar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.1, 0.38), steelMat);
        wheelGroup.add(hubBar);

        this.hullTilt.add(wheelGroup);
        this.wheels.push(wheelGroup);
      }

      // 3 KV upper return rollers
      for (const rz of [-1.2, 0, 1.2]) {
        const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.64, 10), steelMat);
        roller.rotation.z = Math.PI / 2;
        roller.position.set(side * 1.47, 0.88, rz);
        this.hullTilt.add(roller);
      }

      // Front idler & rear toothed drive sprocket
      for (const [ez, r] of [[2.15, 0.34], [-2.15, 0.36]]) {
        const sprocket = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.64, 10), steelMat);
        sprocket.rotation.z = Math.PI / 2;
        sprocket.position.set(side * 1.47, 0.56, ez);
        this.hullTilt.add(sprocket);
        this.wheels.push(sprocket);
      }
    }

    // Authentic KV fender stowage boxes (right & rear-left fenders) + rolled canvas tarp
    const toolboxFront = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 1.05), oliveDark);
    toolboxFront.position.set(1.48, 1.4, 0.55);
    toolboxFront.castShadow = true;
    this.hullTilt.add(toolboxFront);

    const toolboxRear = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.92), oliveDark);
    toolboxRear.position.set(1.48, 1.39, -0.82);
    toolboxRear.castShadow = true;
    this.hullTilt.add(toolboxRear);

    const tarp = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.05, 10), tarpMat);
    tarp.rotation.x = Math.PI / 2;
    tarp.position.set(-1.48, 1.38, 0.35);
    tarp.castShadow = true;
    this.hullTilt.add(tarp);
  }

  _buildTurret() {
    this.turretGroup = new THREE.Group();
    this.turretGroup.position.set(0, 1.44, 0.12);
    this.hullTilt.add(this.turretGroup);

    const turretMain = this._trackFlash(makeStyledMaterial(0x5b6e44, { roughness: 0.7, metalness: 0.17 }));
    const turretDark = this._trackFlash(makeStyledMaterial(0x455433, { roughness: 0.76, metalness: 0.2 }));
    const gunSteel = this._trackFlash(makeStyledMaterial(0x3e4639, { roughness: 0.56, metalness: 0.38 }));
    const boreMat = makeStyledMaterial(0x141414, { roughness: 0.95 });
    const starMat = makeStyledMaterial(0xc83e2b, { roughness: 0.55 });
    const rivetMat = makeStyledMaterial(0x37422a, { roughness: 0.65, metalness: 0.3 });

    // Armored turret ring collar
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.16, 0.24, 20), turretDark);
    ring.position.y = 0.1;
    this.turretGroup.add(ring);

    // ICONIC KV-2 TALL BOXY TURRET
    const boxBody = new THREE.Mesh(new THREE.BoxGeometry(2.06, 1.5, 2.58), turretMain);
    boxBody.position.set(0, 0.94, -0.14);
    boxBody.castShadow = true;
    boxBody.receiveShadow = true;
    this.turretGroup.add(boxBody);

    // Beveled roof plate + rain guard strips
    const roofPlate = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.13, 2.44), turretDark);
    roofPlate.position.set(0, 1.72, -0.14);
    roofPlate.castShadow = true;
    this.turretGroup.add(roofPlate);

    // Vertical armor plate rivets & side vision ports + lifting hooks
    for (const side of [-1, 1]) {
      const sidePlate = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.62, 0.85), turretDark);
      sidePlate.position.set(side * 1.04, 0.92, -0.45);
      this.turretGroup.add(sidePlate);

      // Pistol/vision port boss
      const port = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.09, 10), gunSteel);
      port.rotation.z = Math.PI / 2;
      port.position.set(side * 1.06, 1.0, -0.45);
      this.turretGroup.add(port);

      // Corner rivets along turret sides
      for (const rz of [-1.25, -0.65, 0.05, 0.65, 1.0]) {
        const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), rivetMat);
        rivet.position.set(side * 1.04, 1.54, rz);
        this.turretGroup.add(rivet);
      }

      // Turret lifting hook + red Soviet star emblem
      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.028, 6, 10), gunSteel);
      hook.rotation.y = Math.PI / 2;
      hook.position.set(side * 1.04, 1.48, 0.38);
      this.turretGroup.add(hook);

      const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.07, 5), starMat);
      badge.rotation.z = Math.PI / 2;
      badge.position.set(side * 1.045, 1.0, 0.45);
      this.turretGroup.add(badge);
    }

    // Authentic KV-2 rear turret hatch & rear ball-mounted machine gun!
    const rearHatch = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.96, 0.09), turretDark);
    rearHatch.position.set(0.32, 0.92, -1.44);
    this.turretGroup.add(rearHatch);

    const rearMgBall = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), gunSteel);
    rearMgBall.position.set(-0.48, 0.98, -1.44);
    this.turretGroup.add(rearMgBall);

    const rearMg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.45, 8), gunSteel);
    rearMg.rotation.x = Math.PI / 2;
    rearMg.position.set(-0.48, 0.98, -1.68);
    this.turretGroup.add(rearMg);

    // Gunner periscope hood & flexible radio whip antenna on turret roof
    const periscope = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.28), turretDark);
    periscope.position.set(-0.62, 1.88, 0.56);
    this.turretGroup.add(periscope);

    this.antennaPivot = new THREE.Group();
    this.antennaPivot.position.set(0.76, 1.78, -1.12);
    this.turretGroup.add(this.antennaPivot);

    const antBase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.18, 8), gunSteel);
    this.antennaPivot.add(antBase);

    const antWhip = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.028, 1.85, 6), gunSteel);
    antWhip.position.y = 0.98;
    this.antennaPivot.add(antWhip);

    // =========================================================================
    // 2. AUTHENTIC KV-2 152mm M-10T HOWITZER & BLOCKY ARMORED MANTLET
    //    Single thick uniform-diameter monoblock barrel (NO two-section Tiger step!)
    // =========================================================================
    // Massive boxy KV-2 Model 1940 armored gun mantlet / recoil housing
    const mantletBase = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.96, 0.52), turretDark);
    mantletBase.position.set(0, 0.96, 1.28);
    mantletBase.castShadow = true;
    this.turretGroup.add(mantletBase);

    // Protruding heavy armored recuperator shield box (iconic KV-2 nose block)
    const mantletBox = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.76, 0.72), turretMain);
    mantletBox.position.set(0, 0.94, 1.54);
    mantletBox.castShadow = true;
    this.turretGroup.add(mantletBox);

    // Corner bolt studs on the blocky KV-2 mantlet front face
    for (const bx of [-0.32, 0.32]) {
      for (const by of [0.64, 1.24]) {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.06, 6), rivetMat);
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(bx, by, 1.91);
        this.turretGroup.add(bolt);
      }
    }

    // Flush coaxial DT MG port on the right front turret cheek
    const coaxMg = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.045, 0.36, 8), gunSteel);
    coaxMg.rotation.x = Math.PI / 2;
    coaxMg.position.set(0.76, 0.98, 1.32);
    this.turretGroup.add(coaxMg);

    // Recoiling 152mm M-10T monoblock howitzer tube (single clean uniform diameter!)
    this.barrelGroup = new THREE.Group();
    this.barrelGroup.position.set(0, 0.98, 1.88);
    this.turretGroup.add(this.barrelGroup);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.225, 1.62, 18), gunSteel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = 0.78;
    barrel.castShadow = true;
    this.barrelGroup.add(barrel);

    // Dark recessed 152mm muzzle bore right at the flat monoblock tip
    const bore = new THREE.Mesh(new THREE.CircleGeometry(0.165, 16), boreMat);
    bore.position.z = 1.595;
    this.barrelGroup.add(bore);

    this.muzzleAnchor = new THREE.Object3D();
    this.muzzleAnchor.position.set(0, 0, 1.72);
    this.barrelGroup.add(this.muzzleAnchor);

    // Open commander's cupola hatch ring & flipped-back lid
    const cupolaRim = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.62, 0.22, 18), turretDark);
    cupolaRim.position.set(0, 1.82, -0.22);
    cupolaRim.castShadow = true;
    this.turretGroup.add(cupolaRim);

    const cupolaHole = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.24, 18), boreMat);
    cupolaHole.position.set(0, 1.82, -0.22);
    this.turretGroup.add(cupolaHole);

    const hatchLid = new THREE.Mesh(new THREE.CylinderGeometry(0.53, 0.53, 0.08, 18), turretMain);
    hatchLid.position.set(0, 2.22, -0.84);
    hatchLid.rotation.x = -1.25;
    hatchLid.castShadow = true;
    this.turretGroup.add(hatchLid);
  }

  /**
   * Jellycat Bashful Fox Cub sitting in the cupola hatch:
   * slender tapered fox head, protruding cream wedge snout with dark nose tip,
   * upright-yet-soft pointed triangular ears with cream inner lining,
   * glossy dark bead eyes, cute paws on the hatch rim, and a fluffy white-tipped
   * fox tail peeking out behind the cupola!
   */
  _buildBashfulFox() {
    this.foxGroup = new THREE.Group();
    this.foxGroup.position.set(0, 1.88, -0.2);
    this.turretGroup.add(this.foxGroup);

    const orangePlush = makeStyledMaterial(0xd96b2b, { roughness: 0.94, metalness: 0.02 });
    const creamPlush = makeStyledMaterial(0xfbf2e1, { roughness: 0.95, metalness: 0.02 });
    const noseDark = makeStyledMaterial(0x1f1612, { roughness: 0.35, metalness: 0.1 });
    const beadBlack = makeStyledMaterial(0x120e0b, { roughness: 0.12, metalness: 0.28 });
    const leatherMat = makeStyledMaterial(0x63391e, { roughness: 0.72, metalness: 0.1 });
    const brassMat = makeStyledMaterial(0xd4a442, { roughness: 0.35, metalness: 0.6 });
    const goggleGlass = makeStyledMaterial(0x9ee2f5, { roughness: 0.15, metalness: 0.2 });

    // Slender, soft sitting Bashful plush torso
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.37, 16, 14), orangePlush);
    torso.scale.set(0.92, 0.98, 0.92);
    torso.position.set(0, 0.16, 0);
    torso.castShadow = true;
    this.foxGroup.add(torso);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), creamPlush);
    belly.scale.set(0.88, 0.94, 0.62);
    belly.position.set(0, 0.14, 0.2);
    this.foxGroup.add(belly);

    // Cozy crimson scarf + fluttering tail
    const scarfMat = makeStyledMaterial(0xc84332, { roughness: 0.88 });
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.072, 10, 18), scarfMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.set(0, 0.44, 0.02);
    this.foxGroup.add(scarf);

    this.scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.42), scarfMat);
    this.scarfTail.position.set(0.2, 0.43, -0.26);
    this.scarfTail.rotation.y = 0.28;
    this.foxGroup.add(this.scarfTail);

    // Signature plume-like bushy Bashful Fox tail with creamy-white tip curving behind hatch!
    this.foxTailPivot = new THREE.Group();
    this.foxTailPivot.position.set(0, 0.12, -0.34);
    this.foxGroup.add(this.foxTailPivot);

    const tailBase = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.38, 8, 12), orangePlush);
    tailBase.rotation.x = -0.88;
    tailBase.rotation.z = 0.28;
    tailBase.position.set(-0.08, 0.14, -0.24);
    tailBase.castShadow = true;
    this.foxTailPivot.add(tailBase);

    const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.145, 0.34, 12), creamPlush);
    tailTip.rotation.x = -0.88;
    tailTip.rotation.z = 0.28;
    tailTip.position.set(-0.18, 0.36, -0.49);
    tailTip.castShadow = true;
    this.foxTailPivot.add(tailTip);

    // Floppy Bashful paws with creamy-white tips resting on the front hatch rim
    this.leftPaw = new THREE.Group();
    this.rightPaw = new THREE.Group();
    for (const [side, pawGroup] of [[-1, this.leftPaw], [1, this.rightPaw]]) {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.22, 6, 10), orangePlush);
      arm.rotation.x = Math.PI / 2.55;
      arm.rotation.z = side * 0.25;
      arm.castShadow = true;
      pawGroup.add(arm);

      const pawTip = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), creamPlush);
      pawTip.position.set(0, -0.04, 0.15);
      pawGroup.add(pawTip);

      pawGroup.position.set(side * 0.3, 0.14, 0.34);
      this.foxGroup.add(pawGroup);
    }

    // Slender, docile-tilted Bashful Fox Head (narrower cranium, NO puffy Shiba cheeks!)
    this.foxHead = new THREE.Group();
    this.foxHead.position.set(0, 0.72, 0.04);
    this.foxGroup.add(this.foxHead);

    // Soft elongated fox cranium (slender in X, longer front-to-back in Z)
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.35, 18, 16), orangePlush);
    cranium.scale.set(0.84, 0.88, 1.04);
    cranium.castShadow = true;
    this.foxHead.add(cranium);

    // Slender russet-orange upper muzzle bridge tapering smoothly forward
    const snoutBridge = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.48, 14), orangePlush);
    snoutBridge.rotation.x = Math.PI / 2 + 0.06;
    snoutBridge.scale.set(0.84, 1.0, 0.7);
    snoutBridge.position.set(0, 0.01, 0.38);
    snoutBridge.castShadow = true;
    this.foxHead.add(snoutBridge);

    // Signature Jellycat Bashful cream-white lower wedge snout & slender jaw (V-shaped taper!)
    const lowerSnout = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.56, 14), creamPlush);
    lowerSnout.rotation.x = Math.PI / 2 - 0.04;
    lowerSnout.scale.set(0.92, 1.0, 0.62);
    lowerSnout.position.set(0, -0.075, 0.36);
    lowerSnout.castShadow = true;
    this.foxHead.add(lowerSnout);

    // Sleek cream fur trim wrapping tightly along the lower sides of the narrow fox face
    const chinTrim = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 12), creamPlush);
    chinTrim.scale.set(0.98, 0.58, 0.94);
    chinTrim.position.set(0, -0.12, 0.08);
    this.foxHead.add(chinTrim);

    // Rounded cream snout tip pad + neat stitched dark nose right at the fox point!
    const snoutTip = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), creamPlush);
    snoutTip.scale.set(0.95, 0.82, 1.0);
    snoutTip.position.set(0, -0.045, 0.59);
    this.foxHead.add(snoutTip);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.066, 12, 10), noseDark);
    nose.scale.set(1.12, 0.78, 0.95);
    nose.position.set(0, -0.025, 0.67);
    this.foxHead.add(nose);

    // Small, bright glossy black safety eyes set gently forward on the slender fox face
    const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), beadBlack);
      eye.position.set(side * 0.145, 0.08, 0.31);
      this.foxHead.add(eye);

      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), glintMat);
      glint.position.set(side * 0.158, 0.098, 0.354);
      this.foxHead.add(glint);
    }

    // Slimmer pushed-up WWII tanker goggles resting high on the narrow forehead
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.024, 8, 22), leatherMat);
    strap.rotation.x = Math.PI / 2 - 0.38;
    strap.scale.set(0.94, 1.08, 1.0);
    strap.position.set(0, 0.15, 0.01);
    this.foxHead.add(strap);

    for (const side of [-1, 1]) {
      const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.055, 14), brassMat);
      frame.rotation.x = Math.PI / 2 - 0.52;
      frame.rotation.z = side * -0.15;
      frame.position.set(side * 0.11, 0.24, 0.24);
      this.foxHead.add(frame);

      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.07, 12), goggleGlass);
      lens.rotation.x = -0.52;
      lens.position.set(side * 0.11, 0.252, 0.268);
      this.foxHead.add(lens);
    }

    // Signature Jellycat Bashful Fox Cub UPRIGHT POINTED TRIANGULAR EARS
    // (russet-orange outer plush + fluffy cream-white inner ear!)
    this.leftEarPivot = new THREE.Group();
    this.rightEarPivot = new THREE.Group();
    for (const [side, pivot] of [[-1, this.leftEarPivot], [1, this.rightEarPivot]]) {
      pivot.position.set(side * 0.19, 0.25, -0.05);
      this.foxHead.add(pivot);

      // Soft pointed triangular fox ear (flattened front-to-back cone!)
      const earOuter = new THREE.Mesh(new THREE.ConeGeometry(0.165, 0.48, 10), orangePlush);
      earOuter.scale.set(0.88, 1.0, 0.48);
      earOuter.position.set(side * 0.03, 0.22, 0);
      earOuter.castShadow = true;
      pivot.add(earOuter);

      // Fluffy creamy-white inner ear lining
      const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.34, 8), creamPlush);
      earInner.scale.set(0.84, 1.0, 0.3);
      earInner.position.set(side * 0.03, 0.19, 0.044);
      pivot.add(earInner);

      // Slight upright sweet outward fox angle (NOT floppy sideways bunny ears!)
      pivot.rotation.z = -side * 0.24;
      pivot.rotation.x = 0.08;
    }
  }

  _buildShieldBubble() {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffd166,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.shieldMesh = new THREE.Mesh(new THREE.SphereGeometry(3.05, 24, 16), mat);
    this.shieldMesh.position.set(0, 1.7, 0);
    this.shieldMesh.visible = false;
    this.root.add(this.shieldMesh);
  }

  setNightMode(isTwilight) {
    this.headlight.intensity = isTwilight ? 6.5 : 0;
  }

  setShieldVisible(visible) {
    this.shieldMesh.visible = visible;
  }

  triggerFireRecoil() {
    this.barrelRecoil = 0.65;
    const recoilPitch = -0.18 * Math.cos(this.turretYaw);
    const recoilRoll = 0.15 * Math.sin(this.turretYaw);
    this.pitchVel += recoilPitch * 9.5;
    this.rollVel += recoilRoll * 9.5;
    this.setFoxMood('fire', 0.65);
  }

  triggerDamageReaction() {
    this.damageFlash = 0.28;
    this.pitchVel += (Math.random() - 0.5) * 1.5;
    this.rollVel += (Math.random() - 0.5) * 1.9;
    this.setFoxMood('duck', 0.8);
  }

  triggerRicochetReaction() {
    this.ricochetFlash = 0.2;
    this.pitchVel += (Math.random() - 0.5) * 0.4;
  }

  triggerHappyReaction() {
    if (this.foxMood !== 'duck') {
      this.setFoxMood('happy', 0.9);
    }
  }

  setFoxMood(mood, duration) {
    this.foxMood = mood;
    this.foxMoodTimer = duration;
  }

  getMuzzleWorldPosition(out = new THREE.Vector3()) {
    this.root.updateMatrixWorld(true);
    return this.muzzleAnchor.getWorldPosition(out);
  }

  getTurretWorldDirection(out = new THREE.Vector3()) {
    const worldYaw = this.root.rotation.y + this.turretYaw;
    return out.set(Math.sin(worldYaw), 0, Math.cos(worldYaw)).normalize();
  }

  update(dt, speed, throttleInput, steerInput) {
    this.animClock += dt;

    // Spin road wheels & drive sprockets
    this.wheelSpin += speed * dt * 1.65;
    for (const w of this.wheels) {
      w.rotation.x = this.wheelSpin;
    }

    // Weighty 52-ton KV-2 suspension spring-damper
    const targetPitch = -throttleInput * 0.055;
    const targetRoll = steerInput * 0.035 * Math.min(1, Math.abs(speed) / 5 + 0.25);
    const k = 32;
    const damping = 6.2;

    this.pitchVel += ((targetPitch - this.pitchAngle) * k - this.pitchVel * damping) * dt;
    this.pitchAngle += this.pitchVel * dt;
    this.rollVel += ((targetRoll - this.rollAngle) * k - this.rollVel * damping) * dt;
    this.rollAngle += this.rollVel * dt;

    const idleVib = Math.sin(this.animClock * 24) * 0.0055;
    this.hullTilt.rotation.x = this.pitchAngle + idleVib;
    this.hullTilt.rotation.z = this.rollAngle;

    // Turret yaw, barrel recoil & swaying radio whip antenna
    this.turretGroup.rotation.y = this.turretYaw;
    this.barrelRecoil = Math.max(0, this.barrelRecoil - dt * 1.4);
    this.barrelGroup.position.z = 1.88 - this.barrelRecoil;

    if (this.antennaPivot) {
      this.antennaPivot.rotation.x = -speed * 0.04 + Math.sin(this.animClock * 5.2) * 0.06 - this.barrelRecoil * 0.5;
      this.antennaPivot.rotation.z = steerInput * 0.14 + Math.cos(this.animClock * 4.3) * 0.04;
    }

    if (this.scarfTail) {
      this.scarfTail.rotation.y = 0.28 + Math.sin(this.animClock * (5 + Math.abs(speed))) * 0.22;
    }

    // Damage / Ricochet metallic glint flash
    if (this.damageFlash > 0) {
      this.damageFlash = Math.max(0, this.damageFlash - dt);
      const intensity = this.damageFlash / 0.28;
      for (const entry of this.flashMaterials) {
        entry.mat.emissive.setRGB(0.85 * intensity, 0.2 * intensity, 0.1 * intensity);
      }
    } else if (this.ricochetFlash > 0) {
      this.ricochetFlash = Math.max(0, this.ricochetFlash - dt);
      const intensity = this.ricochetFlash / 0.2;
      for (const entry of this.flashMaterials) {
        entry.mat.emissive.setRGB(0.35 * intensity, 0.55 * intensity, 0.65 * intensity);
      }
    } else if (this.flashMaterials[0].mat.emissive.r > 0.001 || this.flashMaterials[0].mat.emissive.b > 0.001) {
      for (const entry of this.flashMaterials) {
        entry.mat.emissive.copy(entry.origEmissive);
      }
    }

    if (this.shieldMesh.visible) {
      this.shieldMesh.rotation.y += dt * 0.9;
      this.shieldMesh.material.opacity = 0.16 + Math.sin(this.animClock * 5) * 0.06;
    }

    // Expressive Bashful Fox animations
    if (this.foxMoodTimer > 0) {
      this.foxMoodTimer -= dt;
      if (this.foxMoodTimer <= 0) {
        this.foxMood = 'idle';
      }
    }

    const driveBounce = Math.abs(speed) * 0.013 * Math.sin(this.animClock * 12);
    let targetFoxY = 1.88 + driveBounce;
    let earFlopX = 0.06 - Math.min(0.28, Math.abs(speed) * 0.022);
    let earOutZ = 0.24 + Math.sin(this.animClock * 3.4) * 0.04;
    let headPitch = 0.05; // Gentle bashful forward head tilt
    let headYaw = Math.sin(this.animClock * 1.6) * 0.14;

    if (this.foxMood === 'fire') {
      // Pointed ears flatten back on 152mm cannon blast!
      earFlopX = -0.82;
      earOutZ = 0.58;
      headPitch = -0.18;
      targetFoxY = 1.82;
    } else if (this.foxMood === 'happy') {
      const hop = Math.abs(Math.sin(this.animClock * 14)) * 0.24;
      targetFoxY = 1.9 + hop;
      earFlopX = 0.18;
      earOutZ = 0.16;
      headYaw = Math.sin(this.animClock * 14) * 0.24;
    } else if (this.foxMood === 'duck') {
      targetFoxY = 1.26;
      earFlopX = -0.68;
      earOutZ = 0.72;
      headPitch = 0.28;
    }

    const fLerp = 1 - Math.exp(-14 * dt);
    this.foxGroup.position.y += (targetFoxY - this.foxGroup.position.y) * fLerp;
    this.foxHead.rotation.x += (headPitch - this.foxHead.rotation.x) * fLerp;
    this.foxHead.rotation.y += (headYaw - this.foxHead.rotation.y) * fLerp;

    this.leftEarPivot.rotation.x += (earFlopX - this.leftEarPivot.rotation.x) * fLerp;
    this.rightEarPivot.rotation.x += (earFlopX - this.rightEarPivot.rotation.x) * fLerp;
    this.leftEarPivot.rotation.z += (earOutZ - this.leftEarPivot.rotation.z) * fLerp;
    this.rightEarPivot.rotation.z += (-earOutZ - this.rightEarPivot.rotation.z) * fLerp;

    // Fluffy fox tail gently wags (faster when happy!)
    if (this.foxTailPivot) {
      const wagSpd = this.foxMood === 'happy' ? 14 : 3.2;
      const wagAmp = this.foxMood === 'happy' ? 0.35 : 0.12;
      this.foxTailPivot.rotation.y = Math.sin(this.animClock * wagSpd) * wagAmp;
    }
  }
}
