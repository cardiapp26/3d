// Vascular Closure Devices · pure-JS mechanical state solver for Groin & Hands 3D scenes.

import { DEVICE_BY_ID } from './closure-data.js';

/**
 * Compute exact 3D Groin & Handle kinematics for (deviceId, stepIndex, activeMistakeId).
 */
export function computeClosureState(deviceId = 'proglide', stepIndex = 0, activeMistakeId = null) {
  const dev = DEVICE_BY_ID[deviceId] || DEVICE_BY_ID.proglide;
  const steps = dev.steps;
  const idx = Math.max(0, Math.min(steps.length - 1, Math.floor(Number(stepIndex) || 0)));
  const step = steps[idx];
  const mistake = activeMistakeId
    ? (step.mistakes || []).find((m) => m.id === activeMistakeId) || null
    : null;

  const base = {
    deviceId: dev.id,
    stepIndex: idx,
    stepCount: steps.length,
    step,
    mistake,
    angleDeg: 45,
    rotateDeg: 0,
    bleedBack: 'none', // 'none' | 'brisk' | 'stopped' | 'drip'
    wireVisible: true,
    deviceInserted: 0, // 0..1 depth in tract
    footOpen: 0, // 0..1
    pulledToWall: 0, // 0..1
    plungerFired: 0, // 0..1
    plungerPulled: 0, // 0..1
    sutureLoopVisible: false,
    knotSeated: 0, // 0..1
    knotLocked: false,
    strandsTrimmed: false,
    trimmerVisible: false,
    // Pre-close specifics
    stitch1Parked: false,
    stitch2Parked: false,
    largeSheathIn: false,
    knot1Seated: 0,
    knot2Seated: 0,
    knot1Locked: false,
    knot2Locked: false,
    // Angio-Seal / MANTA specifics
    locatorVisible: false,
    sheathDepth: 0, // 0..1
    anchorDeployed: 0, // 0..1
    anchorAgainstWall: 0, // 0..1
    collagenDeployed: 0, // 0..1
    tamperDepth: 0, // 0..1
    steelLockSeated: 0, // 0..1
    tensionGreen: false,
    // Figure-of-8 specifics
    caudalBite: false,
    acrossBite: false,
    cranialBite: false,
    knotFormed: false,
    knotCinched: 0,
    oozeLevel: 1,
    // Handle directional cue
    cue: 'none'
  };

  if (dev.id === 'proglide') {
    // 0:flush, 1:swap, 2:advance-mark, 3:lever-up, 4:pull-wall, 5:plunger-in, 6:plunger-out,
    // 7:quickcut, 8:lever-down, 9:take-strands, 10:device-out, 11:slide-knot, 12:wire-out-lock, 13:trim
    base.wireVisible = idx === 1 || (idx >= 9 && idx <= 11);
    base.deviceInserted = idx === 0 ? 0 : (idx === 1 ? 0.55 : (idx <= 8 ? 1.0 : (idx === 9 ? 0.45 : 0)));
    base.bleedBack = idx === 2 || idx === 3 ? 'brisk' : (idx >= 4 && idx <= 8 ? 'stopped' : 'none');
    base.footOpen = idx >= 3 && idx <= 7 ? 1 : 0;
    base.pulledToWall = idx >= 4 && idx <= 7 ? 1 : 0;
    base.plungerFired = idx === 5 ? 1 : 0;
    base.plungerPulled = idx >= 6 && idx <= 8 ? 1 : 0;
    base.sutureLoopVisible = idx >= 6;
    base.knotSeated = idx >= 11 ? 1 : (idx === 10 ? 0.25 : 0);
    base.knotLocked = idx >= 12;
    base.trimmerVisible = idx === 11 || idx === 13;
    base.strandsTrimmed = idx === 13;

    const cues = ['flush', 'advance', 'advance', 'lever-up', 'pull-back', 'plunger-in', 'plunger-out', 'quickcut', 'lever-down', 'pull-back', 'pull-back', 'push-trimmer', 'pull-white', 'trim'];
    base.cue = cues[idx] || 'none';

    if (mistake?.id === 'angle30') { base.angleDeg = 30; base.plungerFired = 1; }
    if (mistake?.id === 'twist') { base.rotateDeg = 35; base.plungerFired = 1; }
    if (mistake?.id === 'tightEarly') { base.deviceInserted = 0.45; base.knotSeated = 0.5; }
    if (mistake?.id === 'lockWhiteEarly') { base.knotSeated = 0.32; base.knotLocked = true; }
    if (mistake?.id === 'lockWithWire') { base.wireVisible = true; base.knotSeated = 0.85; base.knotLocked = true; }
    return base;
  }

  if (dev.id === 'preclose') {
    // 0:flush, 1:swap1, 2:mark1, 3:turn1, 4:deploy1, 5:park1, 6:rewire1, 7:dev2, 8:deploy2, 9:sheath, 10:cinch, 11:lock
    base.wireVisible = idx === 1 || idx === 6 || idx === 9 || idx === 10;
    base.deviceInserted = (idx >= 1 && idx <= 4) || idx === 7 || idx === 8 ? 1 : (idx === 5 || idx === 6 ? 0.42 : 0);
    base.rotateDeg = (idx >= 3 && idx <= 5) ? -30 : ((idx === 7 || idx === 8) ? 30 : 0);
    base.bleedBack = idx === 2 || idx === 3 || idx === 7 ? 'brisk' : (idx === 4 || idx === 8 ? 'stopped' : 'none');
    base.footOpen = idx === 4 || idx === 8 ? 1 : 0;
    base.pulledToWall = idx === 4 || idx === 8 ? 1 : 0;
    base.plungerFired = idx === 4 || idx === 8 ? 1 : 0;
    base.stitch1Parked = idx >= 5;
    base.stitch2Parked = idx >= 8;
    base.largeSheathIn = idx === 9;
    base.knot1Seated = idx >= 10 ? 1 : 0;
    base.knot2Seated = idx >= 10 ? 1 : 0;
    base.knot1Locked = idx === 11;
    base.knot2Locked = idx === 11;
    base.trimmerVisible = idx === 10 || idx === 11;
    base.strandsTrimmed = idx === 11;
    base.cue = idx === 3 || idx === 7 ? 'rotate' : (idx === 4 || idx === 8 ? 'plunger-in' : (idx === 10 ? 'push-trimmer' : 'advance'));

    if (mistake?.id === 'overRotate60') base.rotateDeg = -60;
    if (mistake?.id === 'lockWithWire') { base.wireVisible = true; base.knot1Locked = true; }
    if (mistake?.id === 'lockKnot2First') { base.knot2Locked = true; base.knot1Locked = false; base.knot1Seated = 0.55; }
    return base;
  }

  if (dev.id === 'angioseal') {
    // 0:angio, 1:snap, 2:swap, 3:depth, 4:remove-loc, 5:insert, 6:set-anchor, 7:pull-wall, 8:collagen, 9:tamp, 10:cut
    base.wireVisible = idx <= 3;
    base.locatorVisible = idx >= 1 && idx <= 3;
    base.sheathDepth = idx === 2 ? 0.7 : (idx >= 3 && idx <= 6 ? 1.0 : (idx === 7 ? 0.58 : 0));
    base.bleedBack = idx === 3 ? 'drip' : 'none';
    base.deviceInserted = idx >= 5 && idx <= 7 ? 1 : 0;
    base.anchorDeployed = idx >= 5 ? 1 : 0;
    base.anchorAgainstWall = idx >= 7 ? 1 : 0;
    base.collagenDeployed = idx >= 8 ? 1 : 0;
    base.tamperDepth = idx === 9 ? 1 : (idx === 10 ? 0.2 : 0);
    base.strandsTrimmed = idx === 10;
    base.cue = idx === 5 ? 'advance' : (idx === 6 || idx === 7 || idx === 8 ? 'pull-back' : (idx === 9 ? 'push-trimmer' : 'none'));

    if (mistake?.id === 'sheathSlide') { base.sheathDepth = 0.35; base.anchorDeployed = 1; }
    if (mistake?.id === 'forcePosterior') { base.sheathDepth = 1.25; base.anchorDeployed = 1; }
    if (mistake?.id === 'fastCap') { base.anchorDeployed = 1; base.rotateDeg = 48; }
    if (mistake?.id === 'tampNoTension') { base.anchorAgainstWall = 0.25; base.collagenDeployed = 1; base.tamperDepth = 1.35; }
    if (mistake?.id === 'tampPastBlack') { base.collagenDeployed = 1; base.tamperDepth = 1.4; }
    return base;
  }

  if (dev.id === 'manta') {
    // 0:depth, 1:exchange, 2:pull-depth, 3:pull-green, 4:cut
    base.wireVisible = idx <= 1;
    base.locatorVisible = idx === 0;
    base.bleedBack = idx === 0 ? 'brisk' : 'none';
    base.sheathDepth = idx === 1 ? 1.0 : (idx === 2 ? 0.72 : 0);
    base.deviceInserted = idx === 1 || idx === 2 ? 1 : 0;
    base.anchorDeployed = idx >= 2 ? 1 : 0;
    base.anchorAgainstWall = idx >= 3 ? 1 : 0;
    base.collagenDeployed = idx >= 3 ? 1 : 0;
    base.steelLockSeated = idx >= 3 ? 1 : 0;
    base.tamperDepth = idx === 3 ? 1 : 0;
    base.tensionGreen = idx >= 3 && !mistake;
    base.strandsTrimmed = idx === 4;
    base.cue = idx === 2 ? 'lever-up' : (idx === 3 ? 'pull-back' : 'advance');

    if (mistake?.id === 'mantaShallow') { base.sheathDepth = 0.28; base.anchorDeployed = 1; }
    if (mistake?.id === 'mantaDeep') { base.tensionGreen = false; base.steelLockSeated = 0.45; }
    return base;
  }

  // Figure-of-8 (6 steps: 0:caudal, 1:across, 2:cranial, 3:knot, 4:down, 5:trim)
  base.wireVisible = false;
  base.caudalBite = idx >= 0;
  base.acrossBite = idx >= 1;
  base.cranialBite = idx >= 2;
  base.knotFormed = idx >= 3;
  base.knotCinched = idx >= 4 ? 1 : 0;
  base.strandsTrimmed = idx === 5;
  base.oozeLevel = idx >= 4 ? 0.08 : 1.0;
  base.cue = idx === 3 ? 'rotate' : (idx === 4 ? 'pull-back' : 'advance');
  return base;
}
