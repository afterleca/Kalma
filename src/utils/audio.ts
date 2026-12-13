/**
 * Web Audio API synthesizer for Kalma's dark ambient atmospheric soundscape
 * Zero external audio dependencies; pure synthesized warm sub-drone and tactile clicks.
 */

let audioCtx: AudioContext | null = null;
let ambientOsc1: OscillatorNode | null = null;
let ambientOsc2: OscillatorNode | null = null;
let masterGain: GainNode | null = null;
let filterNode: BiquadFilterNode | null = null;
let isPlayingAmbient = false;

function getAudioContext(): AudioContext {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

export function playTactileClick(frequency = 280, duration = 0.04) {
  try {
    const ctx = getAudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(frequency, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + duration);

    gain.gain.setValueAtTime(0.04, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {
    // Ignore audio errors gracefully if user gesture restriction applies
  }
}

export function playIntroApertureSound() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;

    // Sub-bass resonance (55Hz -> 38Hz)
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(65, now);
    subOsc.frequency.exponentialRampToValueAtTime(38, now + 0.6);

    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.08, now + 0.05);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

    subOsc.connect(subGain);
    subGain.connect(ctx.destination);
    subOsc.start(now);
    subOsc.stop(now + 0.7);

    // Resonant harmonic chime (440Hz -> 660Hz)
    const highOsc = ctx.createOscillator();
    const highGain = ctx.createGain();
    highOsc.type = 'triangle';
    highOsc.frequency.setValueAtTime(440, now);
    highOsc.frequency.exponentialRampToValueAtTime(587.33, now + 0.4);

    highGain.gain.setValueAtTime(0.001, now);
    highGain.gain.linearRampToValueAtTime(0.025, now + 0.06);
    highGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);

    highOsc.connect(highGain);
    highGain.connect(ctx.destination);
    highOsc.start(now);
    highOsc.stop(now + 0.55);
  } catch {
    // Safe fallback
  }
}

export function playApertureShutterReleaseSound() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;

    // Optical shutter mechanical latch impulse (1100Hz -> 220Hz)
    const clickOsc = ctx.createOscillator();
    const clickGain = ctx.createGain();
    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(1100, now);
    clickOsc.frequency.exponentialRampToValueAtTime(220, now + 0.045);

    clickGain.gain.setValueAtTime(0.065, now);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

    clickOsc.connect(clickGain);
    clickGain.connect(ctx.destination);
    clickOsc.start(now);
    clickOsc.stop(now + 0.055);

    // Deep hydraulic aperture release breath (92Hz -> 32Hz)
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(92, now + 0.02);
    subOsc.frequency.exponentialRampToValueAtTime(32, now + 0.5);

    subGain.gain.setValueAtTime(0.001, now + 0.02);
    subGain.gain.linearRampToValueAtTime(0.08, now + 0.06);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

    subOsc.connect(subGain);
    subGain.connect(ctx.destination);
    subOsc.start(now + 0.02);
    subOsc.stop(now + 0.58);
  } catch {
    // Safe fallback
  }
}

export function playAddedToCartTone() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    
    // Two gentle chime notes: D4 -> G4
    [293.66, 392.0].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const startTime = now + idx * 0.08;
      const duration = 0.25;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.05, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + duration);
    });
  } catch {
    // Graceful fallback
  }
}

export function toggleAmbientSound(onToggleStateChange?: (playing: boolean) => void): boolean {
  try {
    const ctx = getAudioContext();

    if (isPlayingAmbient) {
      stopAmbientSound();
      if (onToggleStateChange) onToggleStateChange(false);
      return false;
    } else {
      startAmbientSound();
      if (onToggleStateChange) onToggleStateChange(true);
      return true;
    }
  } catch {
    return false;
  }
}

function startAmbientSound() {
  if (isPlayingAmbient) return;
  const ctx = getAudioContext();

  masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
  masterGain.gain.linearRampToValueAtTime(0.035, ctx.currentTime + 3); // Soft 3s fade in

  filterNode = ctx.createBiquadFilter();
  filterNode.type = 'lowpass';
  filterNode.frequency.setValueAtTime(260, ctx.currentTime);
  filterNode.Q.setValueAtTime(2.0, ctx.currentTime);

  // Sub drone fundamental: 55Hz (A1) & 82.4Hz (E2 fifth)
  ambientOsc1 = ctx.createOscillator();
  ambientOsc1.type = 'triangle';
  ambientOsc1.frequency.setValueAtTime(55, ctx.currentTime);

  ambientOsc2 = ctx.createOscillator();
  ambientOsc2.type = 'sine';
  ambientOsc2.frequency.setValueAtTime(82.4, ctx.currentTime);

  ambientOsc1.connect(filterNode);
  ambientOsc2.connect(filterNode);
  filterNode.connect(masterGain);
  masterGain.connect(ctx.destination);

  ambientOsc1.start();
  ambientOsc2.start();
  isPlayingAmbient = true;
}

export function stopAmbientSound() {
  if (!isPlayingAmbient || !audioCtx) return;

  if (masterGain) {
    masterGain.gain.linearRampToValueAtTime(0.0001, audioCtx.currentTime + 1.2);
    setTimeout(() => {
      try {
        ambientOsc1?.stop();
        ambientOsc2?.stop();
        ambientOsc1?.disconnect();
        ambientOsc2?.disconnect();
      } catch {
        // Safe cleanup
      }
      ambientOsc1 = null;
      ambientOsc2 = null;
      masterGain = null;
      filterNode = null;
      isPlayingAmbient = false;
    }, 1200);
  } else {
    isPlayingAmbient = false;
  }
}

export function getIsAmbientPlaying(): boolean {
  return isPlayingAmbient;
}
