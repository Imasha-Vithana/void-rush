
let audioContext: AudioContext | null = null;
let masterGain: GainNode | null = null;

const SOUND_STORAGE_KEY = "void-rush-sound-enabled";

// LOAD SAVED SOUND PREFERENCE
function readSoundPreference(): boolean {
  if (typeof window === "undefined") return true;

  try {
    const saved = localStorage.getItem(SOUND_STORAGE_KEY);
    return saved === null ? true : saved === "true";
  } catch {
    return true;
  }
}

let soundEnabled = readSoundPreference();

// CHECK SOUND STATUS
export function isSoundEnabled(): boolean {
  return soundEnabled;
}

// CHANGE SOUND STATUS
export function setSoundEnabled(enabled: boolean) {
  soundEnabled = enabled;

  try {
    localStorage.setItem(
      SOUND_STORAGE_KEY,
      String(enabled)
    );
  } catch {
    // Sound still works without browser storage.
  }

  if (audioContext && masterGain) {
    const now = audioContext.currentTime;

    masterGain.gain.cancelScheduledValues(now);

    masterGain.gain.setTargetAtTime(
      enabled ? 1 : 0,
      now,
      0.015
    );
  }
}

// CREATE AUDIO CONTEXT
function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") {
    return null;
  }

  if (!window.AudioContext) {
    return null;
  }

  if (!audioContext) {
    audioContext = new AudioContext();

    masterGain = audioContext.createGain();

    masterGain.gain.value = soundEnabled ? 1 : 0;

    masterGain.connect(audioContext.destination);
  }

  return audioContext;
}

// UNLOCK AUDIO AFTER USER INTERACTION
export function unlockAudio() {
  const context = getAudioContext();

  if (context && context.state === "suspended") {
    void context.resume().catch(() => {
      // Audio may remain unavailable in restricted browsers.
    });
  }
}

// GENERATE ONE SHORT SOUND
function playTone(
  frequency: number,
  duration: number,
  volume = 0.06,
  delay = 0,
  endFrequency?: number,
) {
  if (!soundEnabled) return;

  const context = getAudioContext();

  if (!context || context.state !== "running" || !masterGain) {
    return;
  }

  const oscillator = context.createOscillator();
  const gain = context.createGain();

  const startTime = context.currentTime + delay;
  const endTime = startTime + duration;

  oscillator.type = "sine";

  oscillator.frequency.setValueAtTime(
    frequency,
    startTime
  );

  if (endFrequency !== undefined) {
    oscillator.frequency.linearRampToValueAtTime(
      endFrequency,
      endTime
    );
  }

  gain.gain.setValueAtTime(0.0001, startTime);

  gain.gain.exponentialRampToValueAtTime(
    volume,
    startTime + 0.015
  );

  gain.gain.exponentialRampToValueAtTime(
    0.0001,
    endTime
  );

  oscillator.connect(gain);
  gain.connect(masterGain);

  oscillator.start(startTime);
  oscillator.stop(endTime + 0.02);
}

// JUMP SOUND
export function playJumpSound() {
  playTone(260, 0.12, 0.045, 0, 480);
}

// STAR COLLECTION SOUND
export function playCollectSound() {
  playTone(660, 0.12, 0.055);
  playTone(880, 0.15, 0.055, 0.1);
  playTone(1100, 0.12, 0.04, 0.2);
}

// OBSTACLE HIT SOUND
export function playHitSound() {
  playTone(180, 0.18, 0.07, 0, 85);
}

// GAME OVER SOUND
export function playGameOverSound() {
  playTone(350, 0.2, 0.055, 0, 250);
  playTone(250, 0.25, 0.06, 0.2, 160);
  playTone(150, 0.35, 0.06, 0.45, 90);
}

// LEVEL COMPLETE SOUND
export function playWinSound() {
  playTone(523, 0.13, 0.055, 0);
  playTone(659, 0.13, 0.055, 0.12);
  playTone(784, 0.16, 0.055, 0.24);
  playTone(1046, 0.3, 0.06, 0.4);
}
