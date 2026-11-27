let audioContext: AudioContext | null = null;

// Create audio context when the player interacts
function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") {
    return null;
  }

  if (!window.AudioContext) {
    return null;
  }

  if (!audioContext) {
    audioContext = new AudioContext();
  }

  return audioContext;
}

// Unlock browser audio after user interaction
export function unlockAudio() {
  const context = getAudioContext();

  if (context && context.state === "suspended") {
    void context.resume().catch(() => {
      // Audio may remain unavailable in restricted browsers.
    });
  }
}

// Generate one short sound
function playTone(
  frequency: number,
  duration: number,
  volume = 0.06,
  delay = 0,
  endFrequency?: number,
) {
  const context = getAudioContext();

  if (!context || context.state !== "running") {
    return;
  }

  const oscillator = context.createOscillator();
  const gain = context.createGain();

  const startTime = context.currentTime + delay;
  const endTime = startTime + duration;

  oscillator.type = "sine";

  oscillator.frequency.setValueAtTime(
    frequency,
    startTime,
  );

  if (endFrequency !== undefined) {
    oscillator.frequency.linearRampToValueAtTime(
      endFrequency,
      endTime,
    );
  }

  gain.gain.setValueAtTime(0.0001, startTime);

  gain.gain.exponentialRampToValueAtTime(
    volume,
    startTime + 0.015,
  );

  gain.gain.exponentialRampToValueAtTime(
    0.0001,
    endTime,
  );

  oscillator.connect(gain);
  gain.connect(context.destination);

  oscillator.start(startTime);
  oscillator.stop(endTime + 0.02);
}

// Jump sound
export function playJumpSound() {
  playTone(260, 0.12, 0.045, 0, 480);
}

// Star collection sound
export function playCollectSound() {
  playTone(660, 0.12, 0.055);
  playTone(880, 0.15, 0.055, 0.1);
  playTone(1100, 0.12, 0.04, 0.2);
}

// Obstacle hit sound
export function playHitSound() {
  playTone(180, 0.18, 0.07, 0, 85);
}

// Game over sound
export function playGameOverSound() {
  playTone(350, 0.2, 0.055, 0, 250);
  playTone(250, 0.25, 0.06, 0.2, 160);
  playTone(150, 0.35, 0.06, 0.45, 90);
}

// Level complete sound
export function playWinSound() {
  playTone(523, 0.13, 0.055, 0);
  playTone(659, 0.13, 0.055, 0.12);
  playTone(784, 0.16, 0.055, 0.24);
  playTone(1046, 0.3, 0.06, 0.4);
}