
import { useState } from "react";
import GameCanvas from "./game/GameCanvas";
import "./App.css";

type ModalType = "help" | null;

// STORAGE KEYS

const BEST_SCORE_KEY = "void-rush-best-score";
const UNLOCKED_LEVEL_KEY = "void-rush-unlocked-level";
const LEVEL_STARS_KEY = "void-rush-level-stars";

// READ BEST SCORE

function readBestScore(): number {
  try {
    const saved = Number(
      localStorage.getItem(BEST_SCORE_KEY) ?? "0"
    );

    return Number.isFinite(saved) ? saved : 0;
  } catch {
    return 0;
  }
}

// READ UNLOCKED LEVEL

function readUnlockedLevel(): number {
  try {
    const saved = Number(
      localStorage.getItem(UNLOCKED_LEVEL_KEY) ?? "1"
    );

    if (!Number.isFinite(saved)) return 1;

    return Math.min(3, Math.max(1, Math.floor(saved)));
  } catch {
    return 1;
  }
}

// READ LEVEL STAR RATINGS

function readLevelStars(): number[] {
  try {
    const saved = JSON.parse(
      localStorage.getItem(LEVEL_STARS_KEY) ?? "[]"
    ) as unknown;

    if (!Array.isArray(saved)) {
      return [0, 0, 0];
    }

    return [0, 1, 2].map((index) => {
      const rating = Number(saved[index] ?? 0);

      return Number.isFinite(rating)
        ? Math.min(3, Math.max(0, Math.floor(rating)))
        : 0;
    });
  } catch {
    return [0, 0, 0];
  }
}

// LEVEL SELECTION SCREEN

type LevelSelectionScreenProps = {
  bestScore: number;
  unlockedLevel: number;
  levelStars: number[];
  onBack: () => void;
  onSelect: (levelIndex: number) => void;
};

function LevelSelectionScreen({
  bestScore,
  unlockedLevel,
  levelStars,
  onBack,
  onSelect,
}: LevelSelectionScreenProps) {
  const levels = [
    {
      number: "01",
      name: "FIRST ESCAPE",
      difficulty: "EASY",
      description:
        "Learn to jump, collect stars and find the exit.",
      theme: "level-one",
      note: "A PERFECT START",
    },
    {
      number: "02",
      name: "RISING ROUTE",
      difficulty: "MEDIUM",
      description:
        "Explore higher platforms and avoid more hazards.",
      theme: "level-two",
      note: "THE CHALLENGE GROWS",
    },
    {
      number: "03",
      name: "VOID PEAK",
      difficulty: "HARD",
      description:
        "Face the ultimate challenge and complete your run.",
      theme: "level-three",
      note: "THE FINAL TEST",
    },
  ];

  return (
    <main className="page level-select-page" id="home">

      <div className="level-select-shell">

        {/* TOP BAR */}
        <header className="level-select-topbar">

          <a className="brand" href="#home">
            <span className="brand-icon">V</span>
            <span>
              VOID RUSH<span className="brand-dot">.</span>
            </span>
          </a>

          <span className="edition-label">
            LEVEL SELECT / 003
          </span>

          <button
            className="level-back-button"
            onClick={onBack}
            type="button"
          >
            ← BACK
          </button>

        </header>

        {/* HEADING */}
        <section className="level-select-heading">

          <span className="level-select-eyebrow">
            YOUR ADVENTURE STARTS HERE
          </span>

          <h1>
            CHOOSE YOUR
            <br />
            <span>LEVEL.</span>
          </h1>

          <p>
            Three worlds. Three challenges.
            <br />
            How far can you go?
          </p>

          <div className="level-select-best-score">

            <span>YOUR BEST SCORE</span>

            <strong>
              {String(bestScore).padStart(4, "0")}
            </strong>

          </div>

        </section>

        {/* LEVEL CARDS */}
        <section
          className="level-select-grid"
          aria-label="Available game levels"
        >

          {levels.map((level, index) => {
            const isUnlocked = index + 1 <= unlockedLevel;
            const earnedStars = levelStars[index] ?? 0;

            return (
              <button
                key={level.number}
                type="button"
                className={`level-select-card ${level.theme} ${
                  isUnlocked ? "unlocked" : "locked"
                }`}
                disabled={!isUnlocked}
                onClick={() => onSelect(index)}
                aria-label={
                  isUnlocked
                    ? `Play level ${level.number}: ${level.name}`
                    : `Level ${level.number} locked`
                }
              >

                <div className="level-select-card-top">

                  <span className="level-select-number">
                    {level.number}
                  </span>

                  <span className="level-select-difficulty">
                    {level.difficulty}
                  </span>

                </div>

                <div className="level-select-card-content">

                  <h2>{level.name}</h2>

                  <p>{level.description}</p>

                  <span className="level-select-note">
                    {level.note}
                  </span>

                </div>

                <div className="level-select-card-bottom">

                  <span className="level-unlock-status">
                    {isUnlocked ? "UNLOCKED ↗" : "🔒 LOCKED"}
                  </span>

                  <div
                    className="level-earned-stars"
                    role="img"
                    aria-label={`${earnedStars} out of 3 stars earned`}
                  >
                    {Array.from(
                      { length: 3 },
                      (_, starIndex) => (
                        <span
                          key={starIndex}
                          className={
                            starIndex < earnedStars
                              ? "earned"
                              : ""
                          }
                        >
                          ★
                        </span>
                      )
                    )}
                  </div>

                </div>

              </button>
            );
          })}

        </section>

        {/* FOOTER NOTE */}
        <footer className="level-select-footer">

          <span>
            ★ COMPLETE LEVELS TO UNLOCK NEW WORLDS
          </span>

          <span>
            VOID RUSH © 2026
          </span>

        </footer>

      </div>

    </main>
  );
}

// CHARACTER ILLUSTRATION

function GameCharacter() {
  return (
    <svg
      className="game-character"
      viewBox="0 0 110 125"
      role="img"
      aria-label="VOID RUSH game character"
    >
      {/* Shadow */}
      <ellipse
        cx="55"
        cy="115"
        rx="35"
        ry="7"
        fill="#292638"
        opacity=".16"
      />

      {/* Left leg */}
      <path
        d="M35 82 L30 105 L48 105 L53 84"
        fill="#292638"
        stroke="#292638"
        strokeWidth="4"
        strokeLinejoin="round"
      />

      {/* Right leg */}
      <path
        d="M60 84 L65 105 L83 105 L76 80"
        fill="#292638"
        stroke="#292638"
        strokeWidth="4"
        strokeLinejoin="round"
      />

      {/* Main body */}
      <rect
        x="22"
        y="25"
        width="67"
        height="63"
        rx="13"
        fill="#FFFAF2"
        stroke="#292638"
        strokeWidth="5"
      />

      {/* Body highlight */}
      <path
        d="M33 33 Q43 28 53 33"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="4"
        strokeLinecap="round"
      />

      {/* Pastel pink scarf */}
      <path
        d="M20 57 Q55 68 91 54 L91 67 Q55 82 20 70 Z"
        fill="#F4B8D0"
        stroke="#292638"
        strokeWidth="4"
      />

      {/* Scarf tail */}
      <path
        d="M70 66 L87 88 L99 80 L91 60"
        fill="#F4B8D0"
        stroke="#292638"
        strokeWidth="4"
        strokeLinejoin="round"
      />

      {/* Scarf decoration */}
      <circle
        cx="55"
        cy="65"
        r="4"
        fill="#F8DF91"
        stroke="#292638"
        strokeWidth="1.5"
      />

      {/* Eyes */}
      <ellipse
        cx="43"
        cy="47"
        rx="5"
        ry="7"
        fill="#292638"
      />

      <ellipse
        cx="70"
        cy="47"
        rx="5"
        ry="7"
        fill="#292638"
      />

      {/* Eye highlights */}
      <circle
        cx="44.5"
        cy="44.5"
        r="1.5"
        fill="#FFFFFF"
      />

      <circle
        cx="71.5"
        cy="44.5"
        r="1.5"
        fill="#FFFFFF"
      />

      {/* Smile */}
      <path
        d="M46 60 Q56 70 67 60"
        fill="none"
        stroke="#292638"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Cheeks */}
      <circle cx="32" cy="60" r="4" fill="#F4B8D0" />
      <circle cx="80" cy="60" r="4" fill="#F4B8D0" />

      {/* Sparkle */}
      <path
        d="M93 22 L97 30 L105 34 L97 38 L93 46 L89 38 L81 34 L89 30 Z"
        fill="#F8DF91"
        stroke="#292638"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// GAME PREVIEW SCENE

function GameScene() {
  return (
    <svg
      className="game-scene"
      viewBox="0 0 640 440"
      role="img"
      aria-label="Pastel platform adventure game preview"
    >
      {/* Background */}
      <rect
        width="640"
        height="440"
        fill="#C9F0E1"
      />

      {/* Background hills */}
      <path
        d="M0 330 Q120 260 245 330 Q370 250 490 315 Q570 270 640 305 V440 H0 Z"
        fill="#B8E8D5"
      />

      {/* Clouds */}
      <g fill="#FFFFFF" opacity=".8">
        <circle cx="80" cy="80" r="25" />
        <circle cx="108" cy="72" r="34" />
        <circle cx="140" cy="84" r="23" />

        <circle cx="500" cy="80" r="24" />
        <circle cx="530" cy="68" r="34" />
        <circle cx="562" cy="82" r="23" />
      </g>

      {/* Background stars */}
      <path
        d="M45 160 L54 175 L70 180 L54 185 L45 200 L38 185 L22 180 L38 175 Z"
        fill="#F8DF91"
      />

      <path
        d="M570 245 L580 263 L598 270 L580 277 L570 295 L561 277 L543 270 L561 263 Z"
        fill="#F4B8D0"
      />

      {/* Platforms */}
      <g
        stroke="#292638"
        strokeWidth="6"
        strokeLinejoin="round"
      >
        <path
          d="M15 360 H175 V400 H15 Z"
          fill="#F8DF91"
        />

        <path
          d="M225 290 H385 V330 H225 Z"
          fill="#F4B8D0"
        />

        <path
          d="M435 225 H625 V265 H435 Z"
          fill="#A8DCE8"
        />

        <path
          d="M190 405 H340 V440 H190 Z"
          fill="#DED5F7"
        />
      </g>

      {/* Platform details */}
      <path
        d="M28 375 H160 M238 305 H370 M450 240 H610"
        stroke="#FFFFFF"
        strokeWidth="4"
        strokeDasharray="12 10"
        strokeLinecap="round"
      />

      {/* Character */}
      <g transform="translate(270 150)">
        <GameCharacter />
      </g>

      {/* Main collectible */}
      <path
        className="scene-floating-star"
        d="M470 135 L481 159 L507 162 L488 180 L493 205 L470 193 L447 205 L452 180 L433 162 L459 159 Z"
        fill="#F8DF91"
        stroke="#292638"
        strokeWidth="5"
        strokeLinejoin="round"
      />

      {/* Small collectible */}
      <path
        className="scene-floating-star scene-star-small"
        d="M360 85 L367 99 L382 102 L371 112 L374 127 L360 120 L346 127 L349 112 L338 102 L353 99 Z"
        fill="#F4B8D0"
        stroke="#292638"
        strokeWidth="3"
        strokeLinejoin="round"
      />

      {/* Hazard */}
      <path
        d="M510 225 L530 190 L550 225 Z"
        fill="#E9A6A6"
        stroke="#292638"
        strokeWidth="5"
        strokeLinejoin="round"
      />

      {/* Ground decoration */}
      <path
        d="M35 425 H150 M420 420 H600"
        stroke="#FFFFFF"
        strokeWidth="4"
        strokeDasharray="8 12"
        opacity=".8"
        strokeLinecap="round"
      />
    </svg>
  );
}

// MAIN APPLICATION

function App() {
  const [modal, setModal] = useState<ModalType>(null);

  const [isPlaying, setIsPlaying] = useState(false);

  const [showLevelSelection, setShowLevelSelection] =
    useState(false);

  const [selectedLevel, setSelectedLevel] = useState(0);

  const [bestScore, setBestScore] = useState<number>(
    readBestScore
  );

  const [unlockedLevel, setUnlockedLevel] = useState(
    readUnlockedLevel
  );

  const [levelStars, setLevelStars] = useState<number[]>(
    readLevelStars
  );

  // REFRESH SAVED PROGRESS

  function refreshLevelProgress() {
    setBestScore(readBestScore());
    setUnlockedLevel(readUnlockedLevel());
    setLevelStars(readLevelStars());
  }

  // OPEN ACTUAL GAME

  if (isPlaying) {
    return (
      <GameCanvas
        initialLevel={selectedLevel}
        onExit={() => {
          refreshLevelProgress();
          setIsPlaying(false);
          setShowLevelSelection(true);
        }}
      />
    );
  }

  // OPEN LEVEL SELECTION

  if (showLevelSelection) {
    return (
      <LevelSelectionScreen
        bestScore={bestScore}
        unlockedLevel={unlockedLevel}
        levelStars={levelStars}
        onBack={() => setShowLevelSelection(false)}
        onSelect={(levelIndex) => {
          setSelectedLevel(levelIndex);
          setIsPlaying(true);
        }}
      />
    );
  }

  // MAIN START SCREEN

  return (
    <main className="page" id="home">

      {/* TOP NAVIGATION */}
      <header className="topbar">

        <a className="brand" href="#home">
          <span className="brand-icon">V</span>

          <span>
            VOID RUSH<span className="brand-dot">.</span>
          </span>
        </a>

        <span className="edition-label">
          THE MINI ARCADE / 001
        </span>

        <div className="top-status">
          <span className="status-dot" />
          READY TO PLAY
        </div>

      </header>

      {/* MAIN GAME SECTION */}
      <section className="game-shell">

        {/* INTRO PANEL */}
        <div className="intro-panel">

          <div className="intro-top">

            <span className="small-label">
              YOUR NEXT OBSESSION
            </span>

            <span className="new-tag">
              NEW GAME ✦
            </span>

          </div>

          {/* GAME TITLE */}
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

          {/* BEST SCORE */}
          <div className="score-card">

            <div>

              <span className="score-label">
                YOUR BEST SCORE
              </span>

              <strong>
                {String(bestScore).padStart(4, "0")}
              </strong>

            </div>

            <span className="trophy">★</span>

          </div>

          {/* MENU BUTTONS */}
          <div className="menu-actions">

            <button
              className="play-button"
              onClick={() => {
                refreshLevelProgress();
                setShowLevelSelection(true);
              }}
            >
              <span>PLAY NOW</span>
              <span className="button-arrow">↗</span>
            </button>

            <button
              className="help-button"
              onClick={() => setModal("help")}
            >
              HOW TO PLAY <span>?</span>
            </button>

          </div>

          <div className="intro-footer">
            <span>✦ MADE FOR FUN</span>
            <span>EST. 2026</span>
          </div>

        </div>

        {/* GAME PREVIEW PANEL */}
        <div className="preview-panel">

          <div className="preview-header">

            <div>

              <span className="preview-label">
                THE ADVENTURE STARTS HERE
              </span>

              <h2>LEVEL 01 / 03</h2>

            </div>

            <div className="lives">
              <span>LIVES</span>
              <strong>♥ ♥ ♥</strong>
            </div>

          </div>

          <div className="scene-frame">

            <div className="scene-sticker">
              LET'S GO!
            </div>

            <GameScene />

            <div className="scene-bottom-label">
              REACH THE GOAL! →
            </div>

          </div>

          <div className="preview-footer">
            <span>3 LEVELS / EASY → HARD</span>
            <span>★ COLLECT STARS</span>
            <span>↗ AVOID HAZARDS</span>
          </div>

        </div>

      </section>

      {/* LEVEL ROADMAP */}
      <section
        className="level-roadmap"
        aria-labelledby="roadmap-title"
      >

        <div className="roadmap-heading">

          <div>

            <span className="roadmap-eyebrow">
              YOUR ADVENTURE
            </span>

            <h2 id="roadmap-title">
              THREE WORLDS. ONE RUN.
            </h2>

          </div>

          <span className="roadmap-count">
            03 LEVELS
          </span>

        </div>

        <div className="roadmap-grid">

          {/* LEVEL 01 */}
          <article className="roadmap-card level-one">

            <div className="roadmap-card-top">
              <span className="roadmap-number">01</span>

              <span className="roadmap-difficulty">
                EASY
              </span>
            </div>

            <h3>FIRST ESCAPE</h3>

            <p>
              Learn to jump, collect stars and find the exit.
            </p>

          </article>

          {/* LEVEL 02 */}
          <article className="roadmap-card level-two">

            <div className="roadmap-card-top">
              <span className="roadmap-number">02</span>

              <span className="roadmap-difficulty">
                MEDIUM
              </span>
            </div>

            <h3>RISING ROUTE</h3>

            <p>
              Explore higher platforms and avoid more hazards.
            </p>

          </article>

          {/* LEVEL 03 */}
          <article className="roadmap-card level-three">

            <div className="roadmap-card-top">
              <span className="roadmap-number">03</span>

              <span className="roadmap-difficulty">
                HARD
              </span>
            </div>

            <h3>VOID PEAK</h3>

            <p>
              Face the ultimate challenge and complete your run.
            </p>

          </article>

        </div>

      </section>

      {/* PAGE FOOTER */}
      <footer className="page-footer">

        <span>VOID RUSH © 2026</span>
        <span>JUMP • DODGE • SURVIVE</span>
        <span>BUILT TO PLAY.</span>

      </footer>

      {/* HOW TO PLAY MODAL */}
      {modal === "help" && (
        <div
          className="modal-backdrop"
          onClick={() => setModal(null)}
        >

          <section
            className="game-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="help-title"
            onClick={(event) => event.stopPropagation()}
          >

            <button
              className="modal-close"
              onClick={() => setModal(null)}
              aria-label="Close dialog"
            >
              ×
            </button>

            <span className="modal-eyebrow">
              QUICK GUIDE / 001
            </span>

            <h2 id="help-title">
              HOW TO PLAY<span>?</span>
            </h2>

            <div className="instruction-row">

              <strong>01</strong>

              <p>
                Move left and right to explore the platforms.
              </p>

            </div>

            <div className="instruction-row">

              <strong>02</strong>

              <p>
                Jump over obstacles and dangerous gaps.
              </p>

            </div>

            <div className="instruction-row">

              <strong>03</strong>

              <p>
                Collect stars and reach the finish point.
              </p>

            </div>

            <p className="modal-note">
              Keyboard and touch controls are available in the game.
            </p>

          </section>

        </div>
      )}

    </main>
  );
}

export default App;
