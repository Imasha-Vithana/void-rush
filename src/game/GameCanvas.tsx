
import { useEffect, useRef, useState } from "react";
import {
  unlockAudio,
  playJumpSound,
  playCollectSound,
  playHitSound,
  playGameOverSound,
  playWinSound,
} from "./sounds";
import "./game.css";

type GameStatus = "playing" | "paused" | "won" | "over";

type Controls = {
  left: boolean;
  right: boolean;
  jump: boolean;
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
  starCollected: boolean;
  jumpWasPressed: boolean;
  status: GameStatus;
};

const WIDTH = 800;
const HEIGHT = 500;

const PLATFORMS = [
  { x: 0, y: 420, width: 250, height: 32 },
  { x: 325, y: 350, width: 175, height: 32 },
  { x: 570, y: 280, width: 230, height: 32 },
];

const STAR = { x: 414, y: 315, radius: 16 };
const SPIKE = { x: 660, y: 250, width: 44, height: 30 };

const BEST_SCORE_KEY = "void-rush-best-score";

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
    // Game remains playable if browser storage is unavailable.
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

  // Character shadow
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

  // Main body
  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = "#171717";
  ctx.lineWidth = 4;

  ctx.fillRect(x, bodyY, width, height - 5);
  ctx.strokeRect(x, bodyY, width, height - 5);

  // Pink scarf
  ctx.fillStyle = "#FF69A6";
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
function GameCanvas({ onExit }: { onExit: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<RuntimeGame | null>(null);

  const controlsRef = useRef<Controls>({
    left: false,
    right: false,
    jump: false,
  });

  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [status, setStatus] = useState<GameStatus>("playing");

  // RESET ALL CONTROLS
  function clearControls() {
    controlsRef.current = {
      left: false,
      right: false,
      jump: false,
    };
  }

  // PAUSE GAME
  function pauseGame() {
    const game = gameRef.current;

    if (!game || game.status !== "playing") return;

    game.status = "paused";
    clearControls();
    setStatus("paused");
  }

  // RESUME GAME
  function resumeGame() {
    const game = gameRef.current;

    if (!game || game.status !== "paused") return;

    game.status = "playing";
    clearControls();
    setStatus("playing");
  }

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

  // GAME ENGINE
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");

    if (!canvas || !ctx) return;

    const game: RuntimeGame = {
      player: {
        x: 55,
        y: 374,
        vx: 0,
        vy: 0,
        width: 36,
        height: 46,
        onGround: true,
      },
      score: 0,
      lives: 3,
      starCollected: false,
      jumpWasPressed: false,
      status: "playing",
    };

    gameRef.current = game;

    let animationId = 0;
    let previousTime = 0;

    // RESET PLAYER
    function resetPlayer() {
      game.player.x = 55;
      game.player.y = 374;
      game.player.vx = 0;
      game.player.vy = 0;
      game.player.onGround = true;

      game.jumpWasPressed = false;
      clearControls();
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
      if (game.status !== "playing") return;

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

      // Keep player inside level
      player.x = Math.max(
        0,
        Math.min(WIDTH - player.width, player.x),
      );

      player.onGround = false;

      // Platform collision
      for (const platform of PLATFORMS) {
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

      // STAR COLLECTION
      if (!game.starCollected) {
        const playerCenterX =
          player.x + player.width / 2;

        const playerCenterY =
          player.y + player.height / 2;

        const distance = Math.hypot(
          playerCenterX - STAR.x,
          playerCenterY - STAR.y,
        );

        if (distance < 32) {
          game.starCollected = true;
          game.score += 100;

          setScore(game.score);
          playCollectSound();
          saveBestScore(game.score);
        }
      }

      // SPIKE COLLISION
      const hitsSpike =
        player.x < SPIKE.x + SPIKE.width &&
        player.x + player.width > SPIKE.x &&
        player.y + player.height > SPIKE.y + 8 &&
        player.y < SPIKE.y + SPIKE.height;

      if (hitsSpike) {
        loseLife();
        return;
      }

      // FALLING OFF LEVEL
      if (player.y > HEIGHT + 40) {
        loseLife();
        return;
      }

      // FINISH FLAG
      if (
        player.x + player.width >= 770 &&
        player.onGround &&
        player.y + player.height <= 280
      ) {
        game.status = "won";
        clearControls();
        setStatus("won");
        playWinSound();
      }
    }

    // DRAW GAME
    function draw(timestamp: number) {
      if (!ctx) return;

      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = "#72DDE5";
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

      // Platforms
      for (const platform of PLATFORMS) {
        ctx.fillStyle = "#171717";

        ctx.fillRect(
          platform.x + 5,
          platform.y + 5,
          platform.width,
          platform.height,
        );

        ctx.fillStyle = "#FFE45E";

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

      // ANIMATED COLLECTIBLE STAR
      if (!game.starCollected) {
        const floatingY =
          Math.sin(timestamp * 0.004) * 5;

        ctx.save();

        ctx.translate(
          STAR.x,
          STAR.y + floatingY,
        );

        ctx.rotate(timestamp * 0.0015);

        ctx.fillStyle = "#FF69A6";
        ctx.strokeStyle = "#171717";
        ctx.lineWidth = 4;

        drawStar(ctx, 0, 0, 19, 9);

        ctx.restore();
      }

      // SPIKE HAZARD
      ctx.fillStyle = "#FF865B";
      ctx.strokeStyle = "#171717";
      ctx.lineWidth = 4;

      ctx.beginPath();

      ctx.moveTo(
        SPIKE.x,
        SPIKE.y + SPIKE.height,
      );

      ctx.lineTo(
        SPIKE.x + SPIKE.width / 2,
        SPIKE.y,
      );

      ctx.lineTo(
        SPIKE.x + SPIKE.width,
        SPIKE.y + SPIKE.height,
      );

      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // FINISH FLAG
      ctx.fillStyle = "#171717";
      ctx.fillRect(760, 195, 7, 85);

      ctx.fillStyle = "#FF69A6";
      ctx.strokeStyle = "#171717";
      ctx.lineWidth = 3;

      ctx.beginPath();
      ctx.moveTo(767, 198);
      ctx.lineTo(795, 208);
      ctx.lineTo(767, 220);
      ctx.closePath();

      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#171717";
      ctx.font = "900 13px Arial";
      ctx.fillText("FINISH", 714, 180);

      // ANIMATED CHARACTER
      drawCharacter(ctx, game.player, timestamp);

      // LEVEL LABEL
      ctx.fillStyle = "#171717";
      ctx.font = "900 15px Arial";
      ctx.fillText("LEVEL 01", 18, 30);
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

      // PAUSE / RESUME WITH P OR ESC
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

    // CLEAR CONTROLS WHEN WINDOW LOSES FOCUS
    function handleBlur() {
      clearControls();
    }

    // AUTOMATICALLY PAUSE WHEN TAB IS HIDDEN
    function handleVisibilityChange() {
      if (document.hidden && game.status === "playing") {
        pauseGame();
      }
    }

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
  }, []);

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

  // RESTART GAME
  function restartGame() {
    const game = gameRef.current;

    if (!game) return;

    game.player.x = 55;
    game.player.y = 374;
    game.player.vx = 0;
    game.player.vy = 0;
    game.player.onGround = true;

    game.score = 0;
    game.lives = 3;
    game.starCollected = false;
    game.jumpWasPressed = false;
    game.status = "playing";

    clearControls();

    setScore(0);
    setLives(3);
    setStatus("playing");
  }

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
            disabled={status === "won" || status === "over"}
            aria-label={
              status === "paused" ? "Resume game" : "Pause game"
            }
          >
            {status === "paused" ? "▶ RESUME" : "Ⅱ PAUSE"}
          </button>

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
            <strong>01</strong>
          </div>

          <div className="hud-card lives-card">
            <span>LIVES</span>
            <strong>
              {"♥ ".repeat(lives).trim() || "—"}
            </strong>
          </div>

        </section>

        {/* GAME CANVAS */}
        <section className="canvas-frame">

          <canvas
            ref={canvasRef}
            width={WIDTH}
            height={HEIGHT}
            aria-label="VOID RUSH playable game"
          />

          {/* PAUSE / GAME RESULT OVERLAY */}
          {status !== "playing" && (
            <div
              className="game-result"
              role="dialog"
              aria-modal="true"
              aria-label={
                status === "paused"
                  ? "Game paused"
                  : status === "won"
                  ? "Level complete"
                  : "Game over"
              }
            >
              <div className="result-card">

                <span className="result-star">
                  {status === "won"
                    ? "★ LEVEL COMPLETE ★"
                    : status === "paused"
                    ? "TAKE A BREATHER"
                    : "TRY AGAIN!"}
                </span>

                <h2>
                  {status === "won"
                    ? "YOU DID IT!"
                    : status === "paused"
                    ? "GAME PAUSED"
                    : "GAME OVER!"}
                </h2>

                <p>
                  {status === "won"
                    ? `Amazing! Your score is ${score}.`
                    : status === "paused"
                    ? "Take a break. Press P or Esc to continue."
                    : "Don't give up. One more run!"}
                </p>

                {status === "paused" ? (
                  <button
                    className="restart-button"
                    onClick={resumeGame}
                  >
                    RESUME GAME ▶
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
