import { useEffect, useRef, useState } from "react";
import { useLocale } from "../../context/locale.context";
import { TICKS_PER_SECOND, canPress, createShift, step } from "../../utils/night/engine";
import { playNight } from "../../utils/night/sound";
import { createStage, loadNight } from "../../utils/night/stage";
import { detectTier } from "../showroom3d/quality";

const STEP = 1 / TICKS_PER_SECOND;
const MAX_CATCH_UP = 0.1; // after a stutter the game slows down instead of jumping ahead
const RESUME_SECONDS = 3;
const SLOW_FRAME = 1 / 24;
const SLOW_FRAMES = 90; // this many slow pictures and the scene is made simpler
const LAST_LOOK = { creature: 1.35, minor: 1.3, lost: 1.5, won: 2.6 }; // seconds before the result

// The moving picture. `run` ({ seed }) is the shift being played, or null behind the menu. A new
// object starts a new shift. `onFrame({ game, tick, mouth, count })` is called for every picture, so
// it must not set React state; `onEvent(event, game)` is called for what happens. `onOver` ends it.
// `pressRef.current()` shuts the door.
const NightCanvas = ({ run, paused, calm, pressRef, onFrame, onEvent, onOver, onReady }) => {
  const { t } = useLocale();
  const canvasRef = useRef(null);
  const latest = useRef({});
  latest.current = { run, paused, calm, onFrame, onEvent, onOver, onReady };
  const [failed, setFailed] = useState(false);
  const [low, setLow] = useState(() => detectTier(window) === "low");

  useEffect(() => {
    let alive = true, frame, cleanUp = () => {};
    setFailed(false);

    loadNight(low).then((parts) => {
      if (!alive) return;
      const canvas = canvasRef.current;
      const stage = createStage(canvas, parts, { low, calm });
      const observer = new ResizeObserver(stage.resize);
      observer.observe(canvas);
      stage.resize();
      latest.current.onReady?.();

      let current = null, game = null, presses = [], waiting = false, left = 0, hold = 0, wasPaused = false;
      let last = performance.now() / 1000, shake = 0, bangAt = -9, overAt = 0, told = false, stepped = 0, slow = 0, beatAt = 0, dim = false;

      pressRef.current = () => {
        if (game && !latest.current.paused && hold <= 0 && canPress(game)) waiting = true;
      };

      const hear = ({ type, visitor, near, ending }, time) => {
        if (type === "press") playNight("press");
        else if (type === "shut") {
          playNight("slam");
          shake = Math.max(shake, 0.6);
          navigator.vibrate?.(25);
        } else if (type === "open") playNight("open");
        else if (type === "enter") playNight("bell");
        else if (type === "points" && near) playNight("near");
        else if (type === "blocked" && visitor.kind !== "minor") {
          bangAt = time + 0.15;
          playNight("bang");
        } else if (type === "refused") {
          playNight("knock");
          playNight("sad");
        } else if (type === "over") {
          overAt = time;
          if (ending === "creature") playNight(latest.current.calm ? "out" : "scream");
          else playNight(ending === "won" ? "dawn" : "out");
          if (ending === "creature" && !latest.current.calm) navigator.vibrate?.([80, 40, 160]);
        }
      };

      // Steps, and a heart that beats faster the closer they come.
      const walk = (time) => {
        const { visitor } = game;
        if (!visitor || visitor.settledAt) return;
        const near = Math.min(1, (game.tick - visitor.from) / (visitor.arrive - visitor.from));
        if (visitor.tell !== "glide" && game.tick - stepped >= 19 - near * 3) {
          stepped = game.tick;
          playNight("step", near);
        }
        if (near > 0.45 && time - beatAt > 0.95 - near * 0.45) {
          beatAt = time;
          playNight("heart", near);
        }
      };

      const loop = (now) => {
        frame = requestAnimationFrame(loop);
        const time = now / 1000;
        const real = Math.max(time - last, 0), passed = Math.min(real, MAX_CATCH_UP);
        last = time;
        if (!low && real < 0.5) {
          slow = real > SLOW_FRAME ? slow + 1 : Math.max(0, slow - 0.5);
          // Not in the middle of a shift: changing over takes a moment.
          if (slow > SLOW_FRAMES && !latest.current.run) return setLow(true);
        }
        const { run, paused, calm, onFrame, onEvent, onOver } = latest.current;

        if (run !== current) {
          current = run;
          game = run && createShift(run.seed);
          [presses, waiting, left, hold, wasPaused, shake, bangAt, overAt, told, stepped] = [[], false, 0, 0, false, 0, -9, 0, false, 0];
        }
        if (wasPaused && !paused) hold = RESUME_SECONDS;
        wasPaused = paused;
        shake = Math.max(0, shake - passed * 3);

        if (!game) return stage.draw({ game: null, time });

        if (hold > 0 && !paused) hold -= passed;
        else if (!paused && !game.over) {
          left += passed;
          while (left >= STEP && !game.over) {
            left -= STEP;
            const pressed = waiting && canPress(game);
            waiting = false;
            if (pressed) presses.push(game.tick + 1);
            step(game, pressed).forEach((event) => {
              hear(event, time);
              onEvent?.(event, game);
            });
          }
          walk(time);
        }

        const since = game.over ? time - overAt : 0;
        const { ending } = game;
        const bites = ending === "creature";
        const tick = game.over ? game.tick + since * TICKS_PER_SECOND * (bites ? 0 : 1) : game.tick + Math.min(1, left / STEP);
        if (bites && !calm) shake = Math.max(shake, 0.9 * (1 - since));
        const lunge = bites && !calm ? Math.min(1, since / 0.55) : 0;
        const dark = bites ? (calm ? Math.min(1, since / 0.35) : since > 0.75 ? 1 : 0.35 * lunge) : ending === "lost" ? Math.min(0.75, since) : 0;
        const banging = time - bangAt;
        const bang = banging > 0 && banging < 0.62 ? 1 - ((banging % 0.22) / 0.22) : 0;
        const power = stage.draw({ game, tick, time, shake: Math.max(shake, bang * 0.35), lunge, dark, bang, dawn: ending === "won" ? Math.min(1, since / 2) : 0 });
        if (power < 0.5 && !dim && !game.over) playNight("flick");
        dim = power < 0.5;
        onFrame?.({ game, tick, mouth: game.over ? null : stage.mouth(), count: hold > 0 && !paused ? Math.ceil(hold) : 0 });
        if (game.over && !told && since > LAST_LOOK[ending]) {
          told = true;
          const { score, served, blocked, met, index, visitor } = game;
          onOver?.({ score, presses, ending, served, blocked, met, index, missed: visitor.kind === "creature" ? visitor.tell : visitor.kind });
        }
        return undefined;
      };
      frame = requestAnimationFrame(loop);
      cleanUp = () => {
        observer.disconnect();
        stage.dispose();
      };
    }).catch((error) => {
      console.error("The night shift could not be drawn:", error.message);
      if (alive) setFailed(true);
    });

    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      cleanUp();
    };
  }, [low, calm]);

  if (failed) return <p role="alert" className="grid size-full place-items-center p-6 text-center">{t("gameLoadFailed")}</p>;
  return (
    <canvas
      key={`${low}${calm}`} // a canvas keeps the graphics context it was first given
      ref={canvasRef}
      className="block size-full"
      role="img"
      aria-label={t("nightCanvasLabel")}
      onPointerDown={(event) => event.button === 0 && pressRef.current()}
    />
  );
};

export default NightCanvas;
