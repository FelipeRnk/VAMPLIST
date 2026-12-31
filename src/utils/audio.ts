let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume();
  }
  return sharedAudioCtx;
}

/**
 * Clean Opium/tech sub-bass drop + razor tick sound (<100ms perceived onset)
 */
export function playCompletionSound(isCriticalHit: boolean): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // Sub-bass punch
  const subOsc = ctx.createOscillator();
  const subGain = ctx.createGain();
  subOsc.type = 'sine';
  subOsc.frequency.setValueAtTime(isCriticalHit ? 145 : 118, now);
  subOsc.frequency.exponentialRampToValueAtTime(34, now + (isCriticalHit ? 0.34 : 0.2));

  subGain.gain.setValueAtTime(0.001, now);
  subGain.gain.linearRampToValueAtTime(isCriticalHit ? 0.34 : 0.22, now + 0.012);
  subGain.gain.exponentialRampToValueAtTime(0.001, now + (isCriticalHit ? 0.42 : 0.26));

  subOsc.connect(subGain);
  subGain.connect(ctx.destination);
  subOsc.start(now);
  subOsc.stop(now + 0.45);

  // Metallic razor click transient
  const clickOsc = ctx.createOscillator();
  const clickGain = ctx.createGain();
  clickOsc.type = 'triangle';
  clickOsc.frequency.setValueAtTime(isCriticalHit ? 1680 : 1240, now);
  clickOsc.frequency.exponentialRampToValueAtTime(320, now + 0.055);

  clickGain.gain.setValueAtTime(0.08, now);
  clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

  clickOsc.connect(clickGain);
  clickGain.connect(ctx.destination);
  clickOsc.start(now);
  clickOsc.stop(now + 0.075);

  // Extra harmonic shimmer on Critical Hit
  if (isCriticalHit) {
    const shimmer = ctx.createOscillator();
    const shimmerGain = ctx.createGain();
    shimmer.type = 'sine';
    shimmer.frequency.setValueAtTime(523.25, now + 0.05);
    shimmer.frequency.exponentialRampToValueAtTime(783.99, now + 0.28);

    shimmerGain.gain.setValueAtTime(0.001, now + 0.05);
    shimmerGain.gain.linearRampToValueAtTime(0.06, now + 0.08);
    shimmerGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    shimmer.connect(shimmerGain);
    shimmerGain.connect(ctx.destination);
    shimmer.start(now + 0.05);
    shimmer.stop(now + 0.38);
  }
}

export function triggerHapticFeedback(): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate([15, 30, 15]);
  }
}
