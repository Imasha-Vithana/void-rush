import GameCanvas from "./game/GameCanvas";
import { useState } from "react";
import "./App.css";

type ModalType = "help" | "ready" | null;

function GameCharacter() {
  return (
    <svg
      className="game-character"
      viewBox="0 0 110 125"
      role="img"
      aria-label="VOID RUSH game character"
    >
      {/* Shadow */}
      <ellipse cx="55" cy="115" rx="35" ry="7" fill="#171717" opacity=".2" />

      {/* Legs */}
      <path
        d="M35 82 L30 105 L48 105 L53 84"
        fill="#171717"
        stroke="#171717"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M60 84 L65 105 L83 105 L76 80"
        fill="#171717"
        stroke="#171717"
        strokeWidth="4"
        strokeLinejoin="round"
      />

      {/* Body */}
      <rect
        x="22"
        y="25"
        width="67"
        height="63"
        rx="12"
        fill="#FFFFFF"
        stroke="#171717"
        strokeWidth="5"
      />

      {/* Scarf */}
      <path d="M20 57 Q55 68 91 54 L91 67 Q55 82 20 70 Z" fill="#FF69A6" stroke="#171717" strokeWidth="4" />
      <path d="M70 66 L87 88 L99 80 L91 60" fill="#FF69A6" stroke="#171717" strokeWidth="4" />

      {/* Eyes */}
      <ellipse cx="43" cy="47" rx="5" ry="7" fill="#171717" />
      <ellipse cx="70" cy="47" rx="5" ry="7" fill="#171717" />

      {/* Smile */}
      <path
        d="M46 60 Q56 70 67 60"
        fill="none"
        stroke="#171717"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Cheeks */}
      <circle cx="32" cy="60" r="4" fill="#FF69A6" />
      <circle cx="80" cy="60" r="4" fill="#FF69A6" />
    </svg>
  );
}

function GameScene() {
  return (
    <svg
      className="game-scene"
      viewBox="0 0 640 440"
      role="img"
      aria-label="A platform adventure with a character, stars and obstacles"
    >
      <rect width="640" height="440" fill="#72DDE5" />

      {/* Background decoration */}
      <circle cx="80" cy="80" r="34" fill="#FFFFFF" opacity=".45" />
      <circle cx="555" cy="100" r="48" fill="#FFFFFF" opacity=".35" />
      <path d="M45 160 L54 175 L70 180 L54 185 L45 200 L38 185 L22 180 L38 175 Z" fill="#FFFFFF" />
      <path d="M570 245 L580 263 L598 270 L580 277 L570 295 L561 277 L543 270 L561 263 Z" fill="#FFFFFF" />

      {/* Platforms */}
      <g stroke="#171717" strokeWidth="6" strokeLinejoin="round">
        <path d="M15 360 H175 V400 H15 Z" fill="#FFE45E" />
        <path d="M225 290 H385 V330 H225 Z" fill="#FFE45E" />
        <path d="M435 225 H625 V265 H435 Z" fill="#FFE45E" />
        <path d="M190 405 H340 V440 H190 Z" fill="#FF69A6" />
      </g>

      {/* Platform details */}
      <path d="M28 375 H160 M238 305 H370 M450 240 H610" stroke="#FFFFFF" strokeWidth="4" strokeDasharray="12 10" />

      {/* Character */}
      <g transform="translate(270 150)">
        <GameCharacter />
      </g>

      {/* Collectible star */}
      <path
        d="M470 135 L481 159 L507 162 L488 180 L493 205 L470 193 L447 205 L452 180 L433 162 L459 159 Z"
        fill="#FFE45E"
        stroke="#171717"
        strokeWidth="5"
        strokeLinejoin="round"
      />

      {/* Hazard */}
      <path
        d="M510 225 L530 190 L550 225 Z"
        fill="#FF865B"
        stroke="#171717"
        strokeWidth="5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function App() {
  const [modal, setModal] = useState<ModalType>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  
  const [bestScore, setBestScore] = useState<number>(() => {
  const saved = localStorage.getItem("void-rush-best-score");

  return saved ? Number(saved) || 0 : 0;
});

    if (isPlaying) {
  return (
    <GameCanvas
      onExit={() => {
        const savedBest = Number(
          localStorage.getItem("void-rush-best-score") ?? "0"
        );

        setBestScore(savedBest);
        setIsPlaying(false);
      }}
    />
  );
}

  return (
    <main className="page">
      <header className="topbar">
        <a className="brand" href="#home">
          <span className="brand-icon">V</span>
          <span>VOID RUSH<span className="brand-dot">.</span></span>
        </a>

        <span className="edition-label">THE MINI ARCADE / 001</span>

        <div className="top-status">
          <span className="status-dot" />
          READY TO PLAY
        </div>
      </header>

      <section className="game-shell" id="home">
        <div className="intro-panel">
          <div className="intro-top">
            <span className="small-label">YOUR NEXT OBSESSION</span>
            <span className="new-tag">NEW GAME ✦</span>
          </div>

          <div className="title-area">
            <h1>
              VOID
              <br />
              <span>RUSH!</span>
            </h1>
            <div className="title-star">✳</div>
          </div>

          <p className="tagline">
            JUMP HIGH.
            <br />
            DODGE FAST.
            <br />
            <strong>DON'T FALL.</strong>
          </p>

          <div className="score-card">
            <div>
              <span className="score-label">YOUR BEST SCORE</span>
              <strong>{String(bestScore).padStart(4, "0")}</strong>
            </div>
            <span className="trophy">★</span>
          </div>

          <div className="menu-actions">
            <button className="play-button" onClick={() => setIsPlaying(true)}>
  <span>PLAY NOW</span>
  <span className="button-arrow">↗</span>
</button>

            <button className="help-button" onClick={() => setModal("help")}>
              HOW TO PLAY <span>?</span>
            </button>
          </div>

          <div className="intro-footer">
            <span>✦ MADE FOR FUN</span>
            <span>EST. 2026</span>
          </div>
        </div>

        <div className="preview-panel">
          <div className="preview-header">
            <div>
              <span className="preview-label">THE ADVENTURE STARTS HERE</span>
              <h2>LEVEL 01</h2>
            </div>

            <div className="lives">
              <span>LIVES</span>
              <strong>♥ ♥ ♥</strong>
            </div>
          </div>

          <div className="scene-frame">
            <div className="scene-sticker">LET'S GO!</div>
            <GameScene />
            <div className="scene-bottom-label">REACH THE GOAL! →</div>
          </div>

          <div className="preview-footer">
            <span>01 / START YOUR RUN</span>
            <span>★ COLLECT STARS</span>
            <span>↗ AVOID HAZARDS</span>
          </div>
        </div>
      </section>

      <footer className="page-footer">
        <span>VOID RUSH © 2026</span>
        <span>JUMP • DODGE • SURVIVE</span>
        <span>BUILT TO PLAY.</span>
      </footer>

      {modal && (
        <div className="modal-backdrop" onClick={() => setModal(null)}>
          <section
            className="game-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => setModal(null)}
              aria-label="Close dialog"
            >
              ×
            </button>

            {modal === "help" ? (
              <>
                <span className="modal-eyebrow">QUICK GUIDE / 001</span>
                <h2>HOW TO PLAY<span>?</span></h2>
                <div className="instruction-row">
                  <strong>01</strong>
                  <p>Move left and right to explore the platforms.</p>
                </div>
                <div className="instruction-row">
                  <strong>02</strong>
                  <p>Jump over obstacles and dangerous gaps.</p>
                </div>
                <div className="instruction-row">
                  <strong>03</strong>
                  <p>Collect stars and reach the finish point.</p>
                </div>
                <p className="modal-note">
                  Keyboard and touch controls will be available in the game.
                </p>
              </>
            ) : (
              <>
                <span className="modal-eyebrow">LEVEL 01 / GET READY</span>
                <h2>READY, PLAYER<span>!</span></h2>
                <p>
                  Your adventure is waiting. The playable level is coming in
                  our next development step.
                </p>
                <button
                  className="play-button modal-action"
                  onClick={() => setModal(null)}
                >
                  BACK TO MENU <span>↗</span>
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  );
}

export default App;