
import { useCallback, useEffect, useRef, useState } from "react";
import {
  unlockAudio,
  playJumpSound,
  playCollectSound,
  playHitSound,
  playGameOverSound,
  playWinSound,
  isSoundEnabled,
  setSoundEnabled,
} from "./sounds";
import "./game.css";


// TYPES

type GameStatus =
  | "playing"
  | "paused"
  | "level-complete"
  | "won"
  | "over";

type Controls = {
  left: boolean;
  right: boolean;
  jump: boolean;
};

type Platform = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type CollectibleStar = {
  x: number;
  y: number;
  radius: number;
};

type CollectionParticle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  rotation: number;
  rotationSpeed: number;
};

type FloatingScore = {
  x: number;
  y: number;
  life: number;
  maxLife: number;
};

type Spike = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type LevelConfig = {
  name: string;
  background: string;
  platformColor: string;
  startX: number;
  platforms: Platform[];
  stars: CollectibleStar[];
  spikes: Spike[];
  goalX: number;
  goalY: number;
};

type RuntimeGame = {
  player: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    width: number;
    height: number;
    onGround: boolean;
  };
  score: number;
  lives: number;
  levelStartLives: number;
  levelIndex: number;
  starsCollected: boolean[];
  jumpWasPressed: boolean;
  status: GameStatus;
};

// CONSTANTS
const WIDTH = 800;
const HEIGHT = 500;

const BEST_SCORE_KEY = "void-rush-best-score";
const UNLOCKED_LEVEL_KEY = "void-rush-unlocked-level";
const LEVEL_STARS_KEY = "void-rush-level-stars";


// THREE LEVEL CONFIGURATIONS
const LEVELS: LevelConfig[] = [
  // LEVEL 01 - EASY
  {
    name: "FIRST ESCAPE",
    background: "#C9F0E1",
    platformColor: "#F8D878",
    startX: 55,
    platforms: [
      { x: 0, y: 420, width: 250, height: 32 },
      { x: 325, y: 350, width: 175, height: 32 },
      { x: 570, y: 280, width: 230, height: 32 },
    ],
    stars: [
      { x: 414, y: 315, radius: 16 },
    ],
    spikes: [
      { x: 660, y: 250, width: 44, height: 30 },
    ],
    goalX: 750,
    goalY: 280,
  },

  // LEVEL 02 - MEDIUM
  {
    name: "RISING ROUTE",
    background: "#DED5F7",
    platformColor: "#F4B8D0",
    startX: 55,
    platforms: [
      { x: 0, y: 420, width: 210, height: 32 },
      { x: 270, y: 350, width: 130, height: 32 },
      { x: 450, y: 285, width: 125, height: 32 },
      { x: 620, y: 350, width: 180, height: 32 },
    ],
    stars: [
      { x: 310, y: 315, radius: 16 },
      { x: 490, y: 250, radius: 16 },
    ],
    spikes: [
      { x: 360, y: 320, width: 34, height: 30 },
      { x: 525, y: 255, width: 34, height: 30 },
      { x: 720, y: 320, width: 30, height: 30 },
    ],
    goalX: 750,
    goalY: 350,
  },

  // LEVEL 03 - HARD
  {
    name: "VOID PEAK",
    background: "#FFDCC8",
    platformColor: "#A8DCE8",
    startX: 55,
    platforms: [
      { x: 0, y: 420, width: 165, height: 32 },
      { x: 225, y: 350, width: 100, height: 32 },
      { x: 370, y: 280, width: 95, height: 32 },
      { x: 510, y: 210, width: 95, height: 32 },
      { x: 650, y: 280, width: 150, height: 32 },
    ],
    stars: [
      { x: 250, y: 315, radius: 16 },
      { x: 395, y: 245, radius: 16 },
      { x: 535, y: 175, radius: 16 },
    ],
    spikes: [
      { x: 285, y: 320, width: 30, height: 30 },
      { x: 430, y: 250, width: 30, height: 30 },
      { x: 570, y: 180, width: 30, height: 30 },
      { x: 715, y: 250, width: 34, height: 30 },
    ],
    goalX: 750,
    goalY: 280,
  },
];


// SAVE HIGH SCORE
function saveBestScore(score: number) {
  try {
    const savedScore = Number(
      localStorage.getItem(BEST_SCORE_KEY) ?? "0"
    );

    if (score > savedScore) {
      localStorage.setItem(
        BEST_SCORE_KEY,
        String(score)
      );
    }
  } catch {
    // Game remains playable without browser storage.
  }
}


// SAVE LEVEL UNLOCKS AND STAR RATINGS
function saveLevelProgress(
  levelIndex: number,
  rating: number
) {
  try {
    const savedUnlocked = Number(
      localStorage.getItem(UNLOCKED_LEVEL_KEY) ?? "1"
    );

    const currentUnlocked = Number.isFinite(savedUnlocked)
      ? Math.min(
          LEVELS.length,
          Math.max(1, Math.floor(savedUnlocked))
        )
      : 1;

    // Unlock the next level
    const nextUnlocked = Math.min(
      LEVELS.length,
      Math.max(currentUnlocked, levelIndex + 2)
    );

    localStorage.setItem(
      UNLOCKED_LEVEL_KEY,
      String(nextUnlocked)
    );

    // Read previously earned ratings
    const stored = JSON.parse(
      localStorage.getItem(LEVEL_STARS_KEY) ?? "[]"
    ) as unknown;

    const savedStars: number[] = Array.from(
      { length: LEVELS.length },
      (_, index) => {
        const value = Array.isArray(stored)
          ? Number(stored[index] ?? 0)
          : 0;

        return Number.isFinite(value)
          ? Math.max(0, Math.min(3, Math.floor(value)))
          : 0;
      }
    );

    // Keep the highest rating earned
    savedStars[levelIndex] = Math.max(
      savedStars[levelIndex],
      rating
    );

    localStorage.setItem(
      LEVEL_STARS_KEY,
      JSON.stringify(savedStars)
    );
  } catch {
    // Game remains playable without browser storage.
  }
}


// DRAW STAR
function drawStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outerRadius: number,
  innerRadius: number,
  rotation = 0,
) {
  ctx.beginPath();

  for (let i = 0; i < 10; i++) {
    const radius =
      i % 2 === 0 ? outerRadius : innerRadius;

    const angle =
      (Math.PI / 5) * i - Math.PI / 2 + rotation;

    const pointX = x + Math.cos(angle) * radius;
    const pointY = y + Math.sin(angle) * radius;

    if (i === 0) {
      ctx.moveTo(pointX, pointY);
    } else {
      ctx.lineTo(pointX, pointY);
    }
  }

  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

// ANIMATED CHARACTER
function drawCharacter(
  ctx: CanvasRenderingContext2D,
  player: RuntimeGame["player"],
  time: number,
) {
  const { x, y, width, height } = player;

  const isRunning =
    player.onGround && Math.abs(player.vx) > 0;

  const walk = isRunning
    ? Math.sin(time * 0.02) * 4
    : 0;

  const bob = isRunning
    ? Math.abs(Math.sin(time * 0.02)) * 2
    : 0;

  const scarfWave = Math.sin(time * 0.012) * 5;
  const bodyY = y - bob;

  // Shadow
  ctx.fillStyle = "rgba(23, 23, 23, 0.2)";
  ctx.beginPath();

  ctx.ellipse(
    x + width / 2 + 5,
    y + height + 3,
    player.onGround ? 19 : 12,
    player.onGround ? 5 : 3,
    0,
    0,
    Math.PI * 2,
  );

  ctx.fill();

  // Animated legs
  ctx.fillStyle = "#171717";

  ctx.fillRect(
    x + 5,
    bodyY + height - 5 + walk,
    9,
    9,
  );

  ctx.fillRect(
    x + 25,
    bodyY + height - 5 - walk,
    9,
    9,
  );

  // Body
  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = "#171717";
  ctx.lineWidth = 4;

  ctx.fillRect(x, bodyY, width, height - 5);
  ctx.strokeRect(x, bodyY, width, height - 5);

  // Pastel pink scarf
  ctx.fillStyle = "#F4B8D0";
  ctx.strokeStyle = "#171717";
  ctx.lineWidth = 3;

  ctx.fillRect(
    x - 2,
    bodyY + 20,
    width + 4,
    9,
  );

  ctx.strokeRect(
    x - 2,
    bodyY + 20,
    width + 4,
    9,
  );

  // Animated scarf tail
  ctx.beginPath();

  ctx.moveTo(x + width - 3, bodyY + 26);

  ctx.lineTo(
    x + width + 11 + scarfWave,
    bodyY + 42,
  );

  ctx.lineTo(
    x + width + 16 + scarfWave,
    bodyY + 32,
  );

  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Eyes
  ctx.fillStyle = "#171717";
  ctx.beginPath();

  ctx.arc(x + 11, bodyY + 14, 3, 0, Math.PI * 2);
  ctx.arc(x + 25, bodyY + 14, 3, 0, Math.PI * 2);

  ctx.fill();

  // Smile
  ctx.beginPath();

  ctx.arc(
    x + 18,
    bodyY + 19,
    5,
    0.2,
    Math.PI - 0.2,
  );

  ctx.strokeStyle = "#171717";
  ctx.lineWidth = 2;
  ctx.stroke();
}

// MAIN GAME COMPONENT
function GameCanvas({
  onExit,
  initialLevel = 0,
}: {
  onExit: () => void;
  initialLevel?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<RuntimeGame | null>(null);

  // VALIDATE SELECTED LEVEL
  const requestedLevel = Number.isFinite(initialLevel)
    ? Math.floor(initialLevel)
    : 0;

  const startingLevelIndex = Math.max(
    0,
    Math.min(LEVELS.length - 1, requestedLevel)
  );

  const controlsRef = useRef<Controls>({
    left: false,
    right: false,
    jump: false,
  });

  // COLLECTION EFFECT REFS
  const collectionParticlesRef =
    useRef<CollectionParticle[]>([]);

  const floatingScoresRef =
    useRef<FloatingScore[]>([]);

  // GAME STATES
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);

  const [levelNumber, setLevelNumber] = useState(
    startingLevelIndex + 1
  );

  const [status, setStatus] = useState<GameStatus>("playing");

  // LEVEL PROGRESS
  const [levelProgress, setLevelProgress] = useState(0);
  const lastProgressRef = useRef(-1);

  // LEVEL STAR RATING
  const [levelRating, setLevelRating] = useState(0);
  const [levelCollectedCount, setLevelCollectedCount] = useState(0);
  const [levelStarCount, setLevelStarCount] = useState(0);

  // SOUND SETTING
  const [soundEnabled, setSoundEnabledState] = useState(
    () => isSoundEnabled()
  );
  // CLEAR CONTROLS
  const clearControls = useCallback(() => {
  controlsRef.current = {
    left: false,
    right: false,
    jump: false,
  };
}, []);
// RESET LEVEL PROGRESS
  function resetLevelProgress() {
    lastProgressRef.current = -1;
    setLevelProgress(0);
  }

  // RESET COLLECTION EFFECTS
  function resetCollectionEffects() {
    collectionParticlesRef.current.length = 0;
    floatingScoresRef.current.length = 0;
  }

  // PAUSE GAME
  const pauseGame = useCallback(() => {
  const game = gameRef.current;

  if (!game || game.status !== "playing") return;

  game.status = "paused";
  clearControls();
  setStatus("paused");
}, [clearControls]);

  // RESUME GAME
  const resumeGame = useCallback(() => {
  const game = gameRef.current;

  if (!game || game.status !== "paused") return;

  game.status = "playing";
  clearControls();
  setStatus("playing");
}, [clearControls]);


  // TOGGLE PAUSE
  function togglePause() {
    const game = gameRef.current;

    if (!game) return;

    if (game.status === "playing") {
      pauseGame();
    } else if (game.status === "paused") {
      resumeGame();
    }
  }


  // TOGGLE GAME SOUND
  function toggleSound() {
    const nextSoundState = !soundEnabled;

    setSoundEnabled(nextSoundState);

    if (nextSoundState) {
      unlockAudio();
    }

    setSoundEnabledState(nextSoundState);
  }

  // START NEXT LEVEL
  function nextLevel() {
    const game = gameRef.current;

    if (!game || game.status !== "level-complete") return;

    const nextIndex = game.levelIndex + 1;

    if (nextIndex >= LEVELS.length) return;

    const next = LEVELS[nextIndex];

    game.levelIndex = nextIndex;
    game.levelStartLives = game.lives;

    setLevelRating(0);
    setLevelCollectedCount(0);
    setLevelStarCount(0);

    game.player.x = next.startX;
    game.player.y =
      next.platforms[0].y - game.player.height;

    game.player.vx = 0;
    game.player.vy = 0;
    game.player.onGround = true;

    game.starsCollected = next.stars.map(() => false);
    game.jumpWasPressed = false;
    game.status = "playing";

    resetCollectionEffects();
    clearControls();
    resetLevelProgress();

    setLevelNumber(nextIndex + 1);
    setStatus("playing");
  }

  // GAME ENGINE
  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    if (!ctx) return;

    // RESET OLD EFFECTS WHEN STARTING A LEVEL
    resetCollectionEffects();

    // USE SHARED EFFECT ARRAYS
    const collectionParticles =
      collectionParticlesRef.current;

    const floatingScores =
      floatingScoresRef.current;

    // START FROM SELECTED LEVEL
    const startingLevel = LEVELS[startingLevelIndex];

    const game: RuntimeGame = {
      player: {
        x: startingLevel.startX,
        y: startingLevel.platforms[0].y - 46,
        vx: 0,
        vy: 0,
        width: 36,
        height: 46,
        onGround: true,
      },

      score: 0,
      lives: 3,
      levelStartLives: 3,
      levelIndex: startingLevelIndex,

      starsCollected: startingLevel.stars.map(() => false),

      jumpWasPressed: false,
      status: "playing",
    };

    gameRef.current = game;

    let animationId = 0;
    let previousTime = 0;

    // PARTICLE COLORS
    const particleColors = [
      "#F8DF91",
      "#F4B8D0",
      "#DED5F7",
      "#A8DCE8",
      "#C9F0E1",
    ];

    // CREATE STAR COLLECTION EFFECT
    function createStarCollectionEffect(x: number, y: number) {
      const particleCount = 14;

      for (let i = 0; i < particleCount; i++) {
        const angle =
          (Math.PI * 2 * i) / particleCount +
          (Math.random() - 0.5) * 0.3;

        const speed = 75 + Math.random() * 115;
        const life = 0.45 + Math.random() * 0.25;

        collectionParticles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 3 + Math.random() * 3,
          life,
          maxLife: life,
          color: particleColors[i % particleColors.length],
          rotation: Math.random() * Math.PI,
          rotationSpeed: (Math.random() - 0.5) * 8,
        });
      }

      floatingScores.push({
        x,
        y: y - 16,
        life: 0.9,
        maxLife: 0.9,
      });
    }


    // UPDATE COLLECTION EFFECTS
    function updateCollectionEffects(deltaTime: number) {
      for (
        let i = collectionParticles.length - 1;
        i >= 0;
        i--
      ) {
        const particle = collectionParticles[i];

        particle.x += particle.vx * deltaTime;
        particle.y += particle.vy * deltaTime;

        particle.vy += 180 * deltaTime;
        particle.rotation += particle.rotationSpeed * deltaTime;
        particle.life -= deltaTime;

        if (particle.life <= 0) {
          collectionParticles.splice(i, 1);
        }
      }

      for (
        let i = floatingScores.length - 1;
        i >= 0;
        i--
      ) {
        const popup = floatingScores[i];

        popup.y -= 38 * deltaTime;
        popup.life -= deltaTime;

        if (popup.life <= 0) {
          floatingScores.splice(i, 1);
        }
      }
    }

    // DRAW COLLECTION EFFECTS
    function drawCollectionEffects(
      context: CanvasRenderingContext2D
    ) {
      // Draw pastel particles
      for (const particle of collectionParticles) {
        const alpha = Math.max(
          0,
          particle.life / particle.maxLife
        );

        context.save();

        context.globalAlpha = alpha;
        context.translate(particle.x, particle.y);
        context.rotate(particle.rotation);

        context.fillStyle = particle.color;
        context.strokeStyle = "#22202B";
        context.lineWidth = 1.2;

        // Diamond-shaped particles
        context.beginPath();

        context.moveTo(0, -particle.size);
        context.lineTo(particle.size * 0.55, 0);
        context.lineTo(0, particle.size);
        context.lineTo(-particle.size * 0.55, 0);

        context.closePath();
        context.fill();
        context.stroke();

        context.restore();
      }

      // Draw floating +100 score
      for (const popup of floatingScores) {
        const alpha = Math.min(
          1,
          (popup.life / popup.maxLife) * 1.3
        );

        const progress =
          1 - popup.life / popup.maxLife;

        const scale =
          1 + Math.sin(progress * Math.PI) * 0.12;

        context.save();

        context.globalAlpha = alpha;
        context.translate(popup.x, popup.y);
        context.scale(scale, scale);

        context.font = "900 20px Arial";
        context.textAlign = "center";
        context.textBaseline = "middle";

        context.lineJoin = "round";
        context.lineWidth = 4;

        context.strokeStyle = "#22202B";
        context.fillStyle = "#FFF1B8";

        context.strokeText("+100", 0, 0);
        context.fillText("+100", 0, 0);

        context.restore();
      }
    }

    // RESET PLAYER
        function resetPlayer() {
      const currentLevel = LEVELS[game.levelIndex];

      game.player.x = currentLevel.startX;
      game.player.y =
        currentLevel.platforms[0].y - game.player.height;

      game.player.vx = 0;
      game.player.vy = 0;
      game.player.onGround = true;

      game.jumpWasPressed = false;

      clearControls();
      resetLevelProgress();
    }

    // LOSE LIFE
    function loseLife() {
      game.lives -= 1;

      setLives(game.lives);

      if (game.lives <= 0) {
        game.status = "over";
        clearControls();
        setStatus("over");
        playGameOverSound();
      } else {
        playHitSound();
        resetPlayer();
      }
    }

    // GAME UPDATE
    function update(deltaTime: number) {
      // Visual effects continue while paused
      updateCollectionEffects(deltaTime);

      if (game.status !== "playing") return;

      const level = LEVELS[game.levelIndex];
      const player = game.player;

      const oldBottom = player.y + player.height;

      // Horizontal movement
      const direction =
        Number(controlsRef.current.right) -
        Number(controlsRef.current.left);

      player.vx = direction * 280;
      player.x += player.vx * deltaTime;

      // Jump
      const jumpPressed = controlsRef.current.jump;

      if (
        jumpPressed &&
        !game.jumpWasPressed &&
        player.onGround
      ) {
        player.vy = -620;
        player.onGround = false;
        playJumpSound();
      }

      game.jumpWasPressed = jumpPressed;

      // Gravity
      player.vy += 1500 * deltaTime;
      player.y += player.vy * deltaTime;

      // Keep player inside the level
      player.x = Math.max(
        0,
        Math.min(WIDTH - player.width, player.x),
      );

      // UPDATE LEVEL PROGRESS
      const progressRange = Math.max(
        1,
        level.goalX - player.width - level.startX
      );

      const progress = Math.round(
        Math.max(
          0,
          Math.min(
            100,
            ((player.x - level.startX) / progressRange) * 100
          )
        )
      );

      // Avoid unnecessary React renders
      if (progress !== lastProgressRef.current) {
        lastProgressRef.current = progress;
        setLevelProgress(progress);
      }

      player.onGround = false;

      // PLATFORM COLLISION
      for (const platform of level.platforms) {
        const newBottom = player.y + player.height;

        const overlaps =
          player.x + player.width > platform.x &&
          player.x < platform.x + platform.width;

        if (
          player.vy >= 0 &&
          oldBottom <= platform.y &&
          newBottom >= platform.y &&
          overlaps
        ) {
          player.y = platform.y - player.height;
          player.vy = 0;
          player.onGround = true;
        }
      }


      // COLLECT STARS
      level.stars.forEach((star, index) => {
        if (game.starsCollected[index]) return;

        const playerCenterX =
          player.x + player.width / 2;

        const playerCenterY =
          player.y + player.height / 2;

        const distance = Math.hypot(
          playerCenterX - star.x,
          playerCenterY - star.y,
        );

        if (distance < star.radius + 16) {
          game.starsCollected[index] = true;

          // CREATE COLLECTION ANIMATION
          createStarCollectionEffect(star.x, star.y);

          // ADD SCORE
          game.score += 100;

          setScore(game.score);
          playCollectSound();
          saveBestScore(game.score);
        }
      });

      // SPIKE COLLISION
      for (const spike of level.spikes) {
        const hitsSpike =
          player.x < spike.x + spike.width &&
          player.x + player.width > spike.x &&
          player.y + player.height > spike.y + 8 &&
          player.y < spike.y + spike.height;

        if (hitsSpike) {
          loseLife();
          return;
        }
      }

      // FALLING OFF LEVEL
      if (player.y > HEIGHT + 40) {
        loseLife();
        return;
      }

      // FINISH LEVEL
      const isAtFinish =
        player.x + player.width >= level.goalX &&
        player.onGround &&
        Math.abs(
          player.y + player.height - level.goalY
        ) < 3;

      if (isAtFinish) {
        clearControls();

        // CALCULATE LEVEL RATING
        const collectedCount =
          game.starsCollected.filter(Boolean).length;

        const totalStars = level.stars.length;

        const collectedAny = collectedCount > 0;

        const collectedAll =
          totalStars > 0 && collectedCount === totalStars;

        const noLivesLost =
          game.lives >= game.levelStartLives;

        // 1 star: Complete the level
        // 2 stars: Collect at least one star
        // 3 stars: Collect all stars without losing lives
        const rating =
          1 +
          Number(collectedAny) +
          Number(collectedAll && noLivesLost);

        // UPDATE RESULT SCREEN
        setLevelRating(rating);
        setLevelCollectedCount(collectedCount);
        setLevelStarCount(totalStars);

        // SAVE UNLOCK AND RATING
        saveLevelProgress(game.levelIndex, rating);

        // Set progress to 100%
        if (lastProgressRef.current !== 100) {
          lastProgressRef.current = 100;
          setLevelProgress(100);
        }

        playWinSound();

        if (game.levelIndex < LEVELS.length - 1) {
          game.status = "level-complete";
          setStatus("level-complete");
        } else {
          game.status = "won";
          setStatus("won");
        }
      }
    }

    // DRAW GAME
    function draw(timestamp: number) {
  // Ensure canvas context exists
  if (!ctx) return;

  const level = LEVELS[game.levelIndex];

      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = level.background;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Clouds
      ctx.fillStyle = "rgba(255, 255, 255, 0.55)";

      ctx.beginPath();

      ctx.arc(95, 82, 25, 0, Math.PI * 2);
      ctx.arc(123, 80, 32, 0, Math.PI * 2);
      ctx.arc(151, 88, 23, 0, Math.PI * 2);

      ctx.fill();

      ctx.beginPath();

      ctx.arc(560, 110, 22, 0, Math.PI * 2);
      ctx.arc(590, 100, 31, 0, Math.PI * 2);
      ctx.arc(620, 110, 22, 0, Math.PI * 2);

      ctx.fill();

      // Background stars
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 1;

      drawStar(ctx, 65, 185, 13, 6);
      drawStar(ctx, 550, 215, 10, 5);

      // PLATFORMS
      for (const platform of level.platforms) {
        // Shadow
        ctx.fillStyle = "#171717";

        ctx.fillRect(
          platform.x + 5,
          platform.y + 5,
          platform.width,
          platform.height,
        );

        // Platform body
        ctx.fillStyle = level.platformColor;

        ctx.fillRect(
          platform.x,
          platform.y,
          platform.width,
          platform.height,
        );

        ctx.strokeStyle = "#171717";
        ctx.lineWidth = 5;

        ctx.strokeRect(
          platform.x,
          platform.y,
          platform.width,
          platform.height,
        );

        // Platform details
        ctx.setLineDash([12, 10]);

        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 3;

        ctx.beginPath();

        ctx.moveTo(
          platform.x + 12,
          platform.y + 15,
        );

        ctx.lineTo(
          platform.x + platform.width - 12,
          platform.y + 15,
        );

        ctx.stroke();

        ctx.setLineDash([]);
      }

      // ANIMATED COLLECTIBLE STARS
      level.stars.forEach((star, index) => {
        if (game.starsCollected[index]) return;

        const floatingY =
          Math.sin(timestamp * 0.004 + index) * 5;

        ctx.save();

        ctx.translate(
          star.x,
          star.y + floatingY,
        );

        ctx.rotate(timestamp * 0.0015);

        ctx.fillStyle = "#F8DF91";
        ctx.strokeStyle = "#171717";
        ctx.lineWidth = 4;

        drawStar(
          ctx,
          0,
          0,
          star.radius + 3,
          star.radius * 0.48,
        );

        ctx.restore();
      });

      // SPIKES
      for (const spike of level.spikes) {
        ctx.fillStyle = "#E9A6A6";
        ctx.strokeStyle = "#171717";
        ctx.lineWidth = 4;

        const spikeCount = Math.max(
          1,
          Math.floor(spike.width / 22),
        );

        const triangleWidth = spike.width / spikeCount;

        for (let i = 0; i < spikeCount; i++) {
          const startX = spike.x + i * triangleWidth;

          ctx.beginPath();

          ctx.moveTo(
            startX,
            spike.y + spike.height,
          );

          ctx.lineTo(
            startX + triangleWidth / 2,
            spike.y,
          );

          ctx.lineTo(
            startX + triangleWidth,
            spike.y + spike.height,
          );

          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }

      // FINISH FLAG
      const flagX = Math.min(
        level.goalX + 20,
        WIDTH - 30
      );

      ctx.fillStyle = "#171717";

      ctx.fillRect(
        flagX,
        level.goalY - 85,
        7,
        85,
      );

      ctx.fillStyle = "#BDADEB";
      ctx.strokeStyle = "#171717";
      ctx.lineWidth = 3;

      ctx.beginPath();

      ctx.moveTo(flagX + 7, level.goalY - 85);
      ctx.lineTo(flagX + 29, level.goalY - 75);
      ctx.lineTo(flagX + 7, level.goalY - 63);

      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // FINISH LABEL
      ctx.fillStyle = "#171717";
      ctx.font = "900 13px Arial";

      ctx.fillText(
        "FINISH",
        Math.max(5, flagX - 48),
        level.goalY - 90,
      );

      // CHARACTER
      drawCharacter(ctx, game.player, timestamp);

      // STAR COLLECTION EFFECTS
      drawCollectionEffects(ctx);

      // LEVEL LABEL
      ctx.fillStyle = "#171717";
      ctx.font = "900 15px Arial";

      ctx.fillText(
        `LEVEL 0${game.levelIndex + 1} - ${level.name}`,
        18,
        30,
      );
    }

    // ANIMATION LOOP
    function loop(timestamp: number) {
      const deltaTime = previousTime
        ? Math.min(
            (timestamp - previousTime) / 1000,
            1 / 30,
          )
        : 0;

      previousTime = timestamp;

      update(deltaTime);
      draw(timestamp);

      animationId = requestAnimationFrame(loop);
    }

    // KEYBOARD DOWN
   function handleKeyDown(event: KeyboardEvent) {
      const key = event.key.toLowerCase();

      // PAUSE / RESUME
      if (key === "p" || key === "escape") {
        event.preventDefault();

        if (event.repeat) return;

        if (game.status === "playing") {
          pauseGame();
        } else if (game.status === "paused") {
          resumeGame();
        }

        return;
      }

      const validKeys = [
        "arrowleft",
        "arrowright",
        "arrowup",
        " ",
        "a",
        "d",
        "w",
      ];

      if (validKeys.includes(key)) {
        event.preventDefault();
        unlockAudio();
      }

      if (game.status !== "playing") return;

      if (key === "arrowleft" || key === "a") {
        controlsRef.current.left = true;
      }

      if (key === "arrowright" || key === "d") {
        controlsRef.current.right = true;
      }

      if (
        key === "arrowup" ||
        key === "w" ||
        key === " "
      ) {
        controlsRef.current.jump = true;
      }
    }

    // KEYBOARD UP
    function handleKeyUp(event: KeyboardEvent) {
      const key = event.key.toLowerCase();

      if (key === "arrowleft" || key === "a") {
        controlsRef.current.left = false;
      }

      if (key === "arrowright" || key === "d") {
        controlsRef.current.right = false;
      }

      if (
        key === "arrowup" ||
        key === "w" ||
        key === " "
      ) {
        controlsRef.current.jump = false;
      }
    }

    // WINDOW BLUR
    function handleBlur() {
      clearControls();
    }

    // AUTO PAUSE WHEN TAB IS HIDDEN
    function handleVisibilityChange() {
      if (document.hidden && game.status === "playing") {
        pauseGame();
      }
    }

    // EVENT LISTENERS
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleBlur);

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange,
    );

    animationId = requestAnimationFrame(loop);

    // CLEANUP
    return () => {
      cancelAnimationFrame(animationId);

      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleBlur);

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange,
      );

      gameRef.current = null;
    };
  }, [startingLevelIndex, pauseGame, resumeGame, clearControls]);


  // TOUCH CONTROLS
  function setControl(
    key: keyof Controls,
    pressed: boolean,
  ) {
    const game = gameRef.current;

    if (pressed && game && game.status !== "playing") {
      return;
    }

    controlsRef.current[key] = pressed;
  }

  // RESTART CURRENTLY SELECTED LEVEL

  function restartGame() {
    const game = gameRef.current;

    if (!game) return;

    const selectedLevelConfig = LEVELS[startingLevelIndex];

    game.levelIndex = startingLevelIndex;

    game.player.x = selectedLevelConfig.startX;

    game.player.y =
      selectedLevelConfig.platforms[0].y -
      game.player.height;

    game.player.vx = 0;
    game.player.vy = 0;
    game.player.onGround = true;

    game.score = 0;
    game.lives = 3;
    game.levelStartLives = 3;

    game.starsCollected =
      selectedLevelConfig.stars.map(() => false);

    game.jumpWasPressed = false;
    game.status = "playing";

    // RESET COLLECTION EFFECTS
    resetCollectionEffects();

    // RESET CONTROLS AND PROGRESS
    clearControls();
    resetLevelProgress();

    // RESET RATING
    setLevelRating(0);
    setLevelCollectedCount(0);
    setLevelStarCount(0);

    // RESET HUD
    setScore(0);
    setLives(3);
    setLevelNumber(startingLevelIndex + 1);
    setStatus("playing");
  }


  // RESULT SCREEN STATES
  const isPaused = status === "paused";
  const isLevelComplete = status === "level-complete";
  const isGameWon = status === "won";
  const isGameOver = status === "over";

  // MAIN GAME UI
  return (
    <main className="game-screen">
      <div className="game-container">

        {/* HEADER */}
        <header className="game-topbar">

          <div className="game-brand">
            <span>V</span> VOID RUSH
          </div>

          <button
            className="pause-button"
            onClick={togglePause}
            disabled={
              isLevelComplete || isGameWon || isGameOver
            }
          >
            {isPaused ? "▶ RESUME" : "Ⅱ PAUSE"}
          </button>

          {/*
            From Uiverse.io by ElsayedShamsEldeen
            https://uiverse.io/ElsayedShamsEldeen/chilly-yak-54
            MIT License
          */}

          <div className="vr-sound-control">

            <input
              type="checkbox"
              id="void-rush-sound-checkbox"
              className="vr-sound-checkbox"
              checked={!soundEnabled}
              onChange={toggleSound}
              aria-label={
                soundEnabled
                  ? "Mute game sounds"
                  : "Enable game sounds"
              }
            />

            <label
              htmlFor="void-rush-sound-checkbox"
              className="vr-toggle-switch"
              title={soundEnabled ? "Mute sound" : "Enable sound"}
            >
              {/* Sound ON */}
              <div className="vr-speaker">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 75 75"
                  aria-hidden="true"
                >
                  <path
                    d="M39.389,13.769 L22.235,28.606 L6,28.606 L6,47.699 L21.989,47.699 L39.389,62.75 L39.389,13.769z"
                    stroke="#fff"
                    strokeWidth="5"
                    strokeLinejoin="round"
                    fill="#fff"
                  />

                  <path
                    d="M48,27.6a19.5,19.5 0 0 1 0,21.4M55.1,20.5a30,30 0 0 1 0,35.6M61.6,14a38.8,38.8 0 0 1 0,48.6"
                    fill="none"
                    stroke="#fff"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                </svg>
              </div>

              {/* Sound OFF */}
              <div className="vr-mute-speaker">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 75 75"
                  aria-hidden="true"
                >
                  <path
                    d="m39,14-17,15H6V48H22l17,15z"
                    fill="#fff"
                    stroke="#fff"
                    strokeWidth="5"
                    strokeLinejoin="round"
                  />

                  <path
                    d="m49,26 20,24m0-24-20,24"
                    fill="none"
                    stroke="#fff"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </label>

          </div>

          <button
            className="exit-button"
            onClick={onExit}
          >
            ← BACK TO MENU
          </button>

        </header>

        {/* GAME HUD */}
        <section className="game-hud">

          <div className="hud-card">
            <span>SCORE</span>

            <strong>
              {String(score).padStart(4, "0")}
            </strong>
          </div>

          <div className="hud-card">
            <span>LEVEL</span>

            <strong>
              {String(levelNumber).padStart(2, "0")} / {LEVELS.length}
            </strong>
          </div>

          <div className="hud-card lives-card">
            <span>LIVES</span>

            <strong>
              {"♥ ".repeat(lives).trim() || "—"}
            </strong>
          </div>

        </section>

        {/* LEVEL PROGRESS BAR */}
        <section className="level-progress">

          <div className="progress-header">
            <span>LEVEL PROGRESS</span>
            <strong>{levelProgress}%</strong>
          </div>

          <div
            className="progress-track"
            role="progressbar"
            aria-label="Progress toward finish"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={levelProgress}
          >
            <div
              className="progress-fill"
              style={{
                width: `${levelProgress}%`,
              }}
            >
              <span className="progress-marker" />
            </div>
          </div>

          <div className="progress-labels">
            <span>START</span>
            <span>FINISH</span>
          </div>

        </section>

        {/* GAME CANVAS */}
        <section className="canvas-frame">

          <canvas
            ref={canvasRef}
            width={WIDTH}
            height={HEIGHT}
            aria-label={`VOID RUSH level ${levelNumber}`}
          />

          {/* PAUSE / LEVEL / GAME OVER OVERLAY */}
          {status !== "playing" && (
            <div
              className="game-result"
              role="dialog"
              aria-modal="true"
              aria-label={
                isPaused
                  ? "Game paused"
                  : isLevelComplete
                  ? "Level complete"
                  : isGameWon
                  ? "Game completed"
                  : "Game over"
              }
            >

              <div className="result-card">

                <span className="result-star">
                  {isPaused
                    ? "TAKE A BREATHER"
                    : isLevelComplete
                    ? `★ LEVEL 0${levelNumber} CLEARED ★`
                    : isGameWon
                    ? "★ ALL LEVELS COMPLETE ★"
                    : "TRY AGAIN!"}
                </span>

                <h2>
                  {isPaused
                    ? "GAME PAUSED"
                    : isLevelComplete
                    ? "GREAT JOB!"
                    : isGameWon
                    ? "YOU DID IT!"
                    : "GAME OVER!"}
                </h2>

                {/* LEVEL STAR RATING */}
                {(isLevelComplete || isGameWon) && (
                  <div className="level-rating">

                    <div
                      className="rating-stars"
                      role="img"
                      aria-label={`Level rating ${levelRating} out of 3`}
                    >
                      {Array.from(
                        { length: 3 },
                        (_, index) => (
                          <span
                            key={index}
                            className={
                              index < levelRating
                                ? "rating-star earned"
                                : "rating-star"
                            }
                          >
                            ★
                          </span>
                        )
                      )}
                    </div>

                    <span className="rating-summary">
                      {levelCollectedCount} / {levelStarCount} STARS COLLECTED
                    </span>

                  </div>
                )}

                <p>
                  {isPaused
                    ? "Take a break. Your adventure is waiting!"
                    : isLevelComplete
                    ? `Level ${levelNumber} complete! Your next challenge is waiting.`
                    : isGameWon
                    ? `You conquered all ${LEVELS.length} levels! Final score: ${score}.`
                    : "Don't give up. One more run!"}
                </p>

                {isPaused ? (

                  <button
                    className="restart-button"
                    onClick={resumeGame}
                  >
                    RESUME GAME ▶
                  </button>

                ) : isLevelComplete ? (

                  <button
                    className="restart-button"
                    onClick={nextLevel}
                  >
                    NEXT LEVEL →
                  </button>

                ) : (

                  <button
                    className="restart-button"
                    onClick={restartGame}
                  >
                    PLAY AGAIN ↻
                  </button>

                )}

                <button
                  className="result-menu-button"
                  onClick={onExit}
                >
                  BACK TO MENU
                </button>

              </div>

            </div>
          )}

        </section>

        {/* TOUCH CONTROLS */}
        <section className="game-controls">

          <div className="movement-controls">

            <button
              className="control-button"
              aria-label="Move left"
              onPointerDown={(event) => {
                event.preventDefault();
                unlockAudio();
                setControl("left", true);
              }}
              onPointerUp={() => setControl("left", false)}
              onPointerLeave={() => setControl("left", false)}
              onPointerCancel={() => setControl("left", false)}
            >
              ←
            </button>

            <button
              className="control-button"
              aria-label="Move right"
              onPointerDown={(event) => {
                event.preventDefault();
                unlockAudio();
                setControl("right", true);
              }}
              onPointerUp={() => setControl("right", false)}
              onPointerLeave={() => setControl("right", false)}
              onPointerCancel={() => setControl("right", false)}
            >
              →
            </button>

          </div>

          <button
            className="jump-button"
            aria-label="Jump"
            onPointerDown={(event) => {
              event.preventDefault();
              unlockAudio();
              setControl("jump", true);
            }}
            onPointerUp={() => setControl("jump", false)}
            onPointerLeave={() => setControl("jump", false)}
            onPointerCancel={() => setControl("jump", false)}
          >
            JUMP ↑
          </button>

        </section>

        {/* INSTRUCTIONS */}
        <footer className="game-instructions">
          <span>← → MOVE</span>
          <span>SPACE / ↑ JUMP</span>
          <span>P / ESC PAUSE</span>
          <span>★ COLLECT STARS</span>
        </footer>

      </div>
    </main>
  );
}

export default GameCanvas;
