import { useEffect, useRef, useState } from "react";
import { useLocale } from "../../context/locale.context";
import { createRace } from "../../utils/lion/challenge";
import { LEFT, NOTHING, RIGHT, TICKS_PER_SECOND, UP, createClimb, createReplay, packInput, seedOfDay, step } from "../../utils/lion/engine";
import { drumNow, playLion, setBand, startBand, stopBand, strikeDrum } from "../../utils/lion/sound";
import { createStage, loadLion } from "../../utils/lion/stage";
import { detectTier } from "../showroom3d/quality";

const STEP = 1 / TICKS_PER_SECOND;
const MAX_CATCH_UP = 0.1; // after a stutter the game slows down instead of jumping ahead
const RESUME_SECONDS = 3;
const SLOW_FRAME = 1 / 24;
const SLOW_FRAMES = 90; // this many slow pictures and the scene is made simpler
const LAST_LOOK = { top: 5.2, fell: 0.5, time: 1.2 }; // seconds before the result

// The moving picture. `run` ({ seed }) is the climb being played, or null behind the menu. A new
// object starts a new climb. `onFrame({ game, head, count })` is called for every picture, so it must
// not set React state; `onEvent(event, game)` is called for what happens. `onOver` ends it.
// `handRef.current.down(side)` and `.up()` are what a finger or a key does. `flag` is the furthest post
// of today. `rival` ({ seed, presses, score, skin, name }) is a friend's climb that is played along with this
// one, tick by tick; `withRival` says early that there will be one.
const LionCanvas = ({ run, rival = null, withRival = false, paused, muted, calm, skin, flag, handRef, onFrame, onEvent, onOver, onReady }) => {
  const { t } = useLocale();
  const canvasRef = useRef(null);
  const stageRef = useRef(null);
  const latest = useRef({});
  latest.current = { run, rival, paused, calm, skin, flag, onFrame, onEvent, onOver, onReady };
  const [failed, setFailed] = useState(false);
  const [low, setLow] = useState(() => detectTier(window) === "low");

  useEffect(() => {
    let alive = true, frame, cleanUp = () => {};
    setFailed(false);

    loadLion({ low, withGhost: withRival }).then((parts) => {
      if (!alive) return;
      const canvas = canvasRef.current;
      const words = { gates: [0, 1, 2, 3].map((i) => t(`lionStage_${i}`).toLocaleUpperCase("vi-VN")), scrolls: [t("lionScroll_0"), t("lionScroll_1")] };
      const stage = createStage(canvas, parts, { low, calm, skin: latest.current.skin, words, play: (...sound) => latest.current.run && playLion(...sound) });
      stageRef.current = stage;
      const observer = new ResizeObserver(stage.resize);
      observer.observe(canvas);
      stage.resize();
      let friend = latest.current.rival;
      const seedOfMenu = () => friend?.seed ?? seedOfDay();
      stage.lay(seedOfMenu());
      stage.plantFlag(latest.current.flag);
      stage.invite(friend);
      latest.current.onReady?.();

      let ghost = null, race = null;
      let current = null, game = null, presses = [], waiting = [], held = 0, early = 0, left = 0, hold = 0, wasPaused = false;
      let last = performance.now() / 1000, shake = 0, overAt = 0, told = false, slow = 0, rolledAt = 0, lived = 1;

      // One touch in a tick, in the order they came.
      handRef.current = {
        down: (side) => {
          held = side;
          if (game && !latest.current.paused && hold <= 0) waiting.push(side);
        },
        up: () => {
          held = 0;
          early = 0;
          if (game && !latest.current.paused && hold <= 0) waiting.push(UP);
        },
      };

      // Only touches that mean something are kept. One that comes a moment before the landing counts
      // from the landing, as long as the finger stays down.
      const nextInput = () => {
        const { mode, flight, over } = game;
        if (over) return NOTHING;
        if (mode === "stand" && early && early === held) {
          const side = early;
          early = 0;
          return side;
        }
        while (waiting.length) {
          const input = waiting.shift();
          if (input === UP ? mode === "charge" : mode === "stand" || mode === "hang" || mode === "pluck" || (mode === "fly" && !flight.stretched && game.tick + 1 - game.since < flight.ticks - 2)) return input;
          if (input !== UP && (mode === "fly" || mode === "fall")) early = input;
        }
        return NOTHING;
      };

      const hear = ({ type, isPerfect, combo, isGold, isHit, isGood, beat, taps, ending }) => {
        if (["jump", "stretch", "hang", "climb", "party", "stage", "dodge", "guest", "saved"].includes(type)) playLion(type);
        else if (type === "pass" || type === "above") playLion(type === "pass" ? "climb" : "guest");
        else if (type === "beaten") playLion("party");
        else if (type === "bite") playLion("bite", isGold);
        else if (type === "grab") playLion("grab", taps);
        else if (type === "beat") {
          strikeDrum();
          playLion("beat", beat);
        } else if (type === "pluck") {
          playLion(isHit ? "bite" : "miss", isGood);
          if (isHit) navigator.vibrate?.(24);
        } else if (type === "bunch") playLion("party");
        else if (type === "hit") {
          playLion("hit");
          shake = 0.6;
          navigator.vibrate?.(60);
        }
        else if (type === "land") {
          playLion(isPerfect ? "perfect" : "land", combo);
          if (isPerfect) navigator.vibrate?.(16);
        } else if (type === "fall") {
          playLion("fall");
          shake = 0.8;
          navigator.vibrate?.([40, 30, 90]);
        } else if (type === "over") playLion(ending === "top" ? "top" : "over");
        if (type === "party") shake = 0.35;
      };

      const loop = (now) => {
        frame = requestAnimationFrame(loop);
        const time = now / 1000;
        const real = Math.max(time - last, 0), passed = Math.min(real, MAX_CATCH_UP);
        last = time;
        if (!low && real < 0.5) {
          slow = real > SLOW_FRAME ? slow + 1 : Math.max(0, slow - 0.5);
          // Not in the middle of a climb: changing over takes a moment.
          if (slow > SLOW_FRAMES && !latest.current.run) return setLow(true);
        }
        const { run, paused, onFrame, onEvent, onOver, flag } = latest.current;

        if (run !== current || friend !== latest.current.rival) {
          if (friend !== latest.current.rival) {
            friend = latest.current.rival;
            stage.invite(friend);
          }
          current = run;
          game = run && createClimb(run.seed);
          ghost = run && friend?.seed === run.seed ? createReplay(friend.seed, friend.presses) : null;
          race = ghost && createRace(friend.score);
          stage.lay(run ? run.seed : seedOfMenu());
          stage.plantFlag(flag);
          stage.restart();
          [presses, waiting, held, early, left, hold, wasPaused, shake, overAt, told] = [[], [], 0, 0, 0, 0, false, 0, 0, false];
        }
        if (wasPaused && !paused) hold = RESUME_SECONDS;
        wasPaused = paused;
        shake = Math.max(0, shake - passed * 2.6);
        const beat = drumNow();

        if (!game) {
          lived += passed;
          return stage.draw({ game: null, tick: 0, time: lived, dt: passed, beat: Math.max(0, Math.sin(lived * 7.8)) ** 5 });
        }

        if (hold > 0 && !paused) hold -= passed;
        else if (!paused && !game.over) {
          left += passed;
          const tell = (event) => {
            if (event.type === "over") overAt = lived;
            hear(event);
            stage.hear(event, game, lived);
            onEvent?.(event, game);
          };
          while (left >= STEP && !game.over) {
            left -= STEP;
            const input = nextInput();
            if (input !== NOTHING) presses.push(packInput(game.tick + 1, input));
            step(game, input).forEach(tell);
            if (!ghost) continue;
            if (!ghost.game.over) ghost.advance();
            race(game, ghost.game).forEach(tell);
          }
          setBand(game.mode === "pluck" ? -1 : game.party ? 2 : game.combo >= 3 ? 1 : 0);
          // The drummer hurries as the jump grows.
          if (game.mode === "charge") {
            const long = Math.min(1, (game.tick - game.since) / 70);
            if (time - rolledAt > 0.13 - long * 0.07) {
              rolledAt = time;
              playLion("roll", long);
            }
          }
        }
        else if (!paused && ghost) {
          // The friend goes on while the player looks at the end of this climb.
          left += passed;
          for (; left >= STEP; left -= STEP) if (!ghost.game.over) ghost.advance();
        }
        // The picture stands still in a pause, but it is drawn, or a turned phone would show nothing.
        if (!paused) lived += passed;
        const between = Math.min(1, left / STEP), tickOf = (one) => one.tick + (one.over ? 0 : between);
        stage.draw({ game, tick: tickOf(game), time: lived, dt: paused ? 0 : passed, beat, shake, rival: ghost && { game: ghost.game, tick: tickOf(ghost.game) } });
        if (paused) return undefined;
        onFrame?.({ game, ghost: ghost?.game, head: stage.headOnScreen(), count: hold > 0 ? Math.ceil(hold) : 0 });
        if (game.over && !told && lived - overAt > LAST_LOOK[game.ending]) {
          told = true;
          const { score, ending, jump, perfects, bestCombo, envelopes, dodged, guests, plucks, lives } = game;
          onOver?.({ score, presses, ending, jump, perfects, bestCombo, envelopes, dodged, guests, plucks, lives });
        }
        return undefined;
      };
      frame = requestAnimationFrame(loop);
      cleanUp = () => {
        observer.disconnect();
        stageRef.current = null;
        stage.dispose();
      };
    }).catch((error) => {
      console.error("The lion dance could not be drawn:", error.message);
      if (alive) setFailed(true);
    });

    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      cleanUp();
    };
  }, [low, calm, withRival]);

  useEffect(() => {
    stageRef.current?.recolour(skin);
  }, [skin]);

  const plays = Boolean(run) && !paused && !muted;
  useEffect(() => {
    if (plays) startBand();
    return stopBand;
  }, [plays]);

  if (failed) return <p role="alert" className="grid size-full place-items-center p-6 text-center">{t("gameLoadFailed")}</p>;

  const down = (event) => {
    if (event.button) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const { left, width } = event.currentTarget.getBoundingClientRect();
    handRef.current.down(event.clientX < left + width / 2 ? LEFT : RIGHT);
  };
  return (
    <canvas
      key={`${low}${calm}${withRival}`} // a canvas keeps the graphics context it was first given
      ref={canvasRef}
      className="block size-full"
      role="img"
      aria-label={t("lionCanvasLabel")}
      onPointerDown={down}
      onPointerUp={() => handRef.current.up()}
      onPointerCancel={() => handRef.current.up()}
      onContextMenu={(event) => event.preventDefault()}
    />
  );
};

export default LionCanvas;
