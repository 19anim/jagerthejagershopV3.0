import { useEffect, useRef, useState } from "react";
import { useLocale } from "../../context/locale.context";
import { TICKS_PER_SECOND, createGame, step } from "../../utils/game/engine";
import { createPainter, loadArt } from "../../utils/game/painter";
import { play } from "../../utils/game/sound";

const STEP = 1 / TICKS_PER_SECOND;
const MAX_CATCH_UP = 0.1; // after a stutter the game slows down instead of jumping ahead
const RESUME_SECONDS = 3;
const IDLE_SPEED = 260; // the runner jogs behind the menu

// The moving picture. `run` ({ seed }) is the game being played, or null behind the menu. A new
// object starts a new game. `onChange(game)` is called when the score or hearts change, up to 60
// times a second, so it must not set React state. `onOver({ score, presses })` ends the game.
const RunnerCanvas = ({ run, runner, paused, onChange, onEvent, onOver }) => {
  const { t } = useLocale();
  const canvasRef = useRef(null);
  const latest = useRef({});
  latest.current = { run, runner, paused, onChange, onEvent, onOver };
  const [failed, setFailed] = useState(false);
  const press = useRef(() => {});

  useEffect(() => {
    let alive = true, frame, cleanUp = () => {};
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || false;

    loadArt().then((art) => {
      if (!alive) return;
      const canvas = canvasRef.current;
      const painter = createPainter(canvas, art, { reduce });
      const observer = new ResizeObserver(painter.resize);
      observer.observe(canvas);
      painter.resize();

      let current = null, game = null, before = null, presses = [], waiting = 0, effects = [];
      let last = performance.now() / 1000, left = 0, idle = 0, shake = 0, hold = 0, wasPaused = false;

      press.current = () => {
        if (game && !game.over && !latest.current.paused && hold <= 0) waiting += 1;
      };

      const advance = (time) => {
        before = { distance: game.distance, y: game.y };
        const pressed = waiting > 0;
        if (pressed) {
          waiting -= 1;
          presses.push(game.tick + 1);
        }
        const { score, hearts } = game;
        const { onChange, onEvent, onOver } = latest.current;
        step(game, pressed).forEach((event) => {
          if (event.type === "jump") play("jump");
          if (event.type === "prize") {
            play("prize");
            effects.push({ kind: "prize", text: `+${event.points}`, x: event.prize.x, y: event.prize.y, at: time });
          }
          if (event.type === "hit") {
            play("hit");
            shake = 1;
            navigator.vibrate?.(60);
          }
          if (event.type === "over") play("over");
          onEvent?.(event);
        });
        if (game.score !== score || game.hearts !== hearts) onChange?.(game);
        if (game.over) onOver?.({ score: game.score, presses });
      };

      const loop = (now) => {
        frame = requestAnimationFrame(loop);
        const time = now / 1000;
        const passed = Math.min(Math.max(time - last, 0), MAX_CATCH_UP);
        last = time;
        const { run, runner, paused, onChange } = latest.current;

        if (run !== current) {
          current = run;
          game = run && createGame(run.seed);
          before = game && { distance: 0, y: 0 };
          [presses, waiting, effects, left, hold, wasPaused] = [[], 0, [], 0, 0, false];
          if (game) onChange?.(game);
        }
        if (wasPaused && !paused) hold = RESUME_SECONDS;
        wasPaused = paused;
        shake = Math.max(0, shake - passed * 4);
        effects = effects.filter(({ at }) => time - at < 0.7);

        if (!game) {
          if (!reduce) idle += passed * IDLE_SPEED;
          painter.draw({ game: null, run: idle, y: 0, runner, time });
          return;
        }
        if (hold > 0 && !paused) hold -= passed;
        else if (!paused && !game.over) {
          left += passed;
          while (left >= STEP && !game.over) {
            left -= STEP;
            advance(time);
          }
        }
        // Between two steps, so it stays smooth on fast screens.
        const part = game.over ? 1 : left / STEP;
        painter.draw({
          game, runner, time, effects, shake,
          run: (before.distance + (game.distance - before.distance) * part) / 100,
          y: Math.max(0, before.y + (game.y - before.y) * part) / 100,
          count: hold > 0 && !paused ? String(Math.ceil(hold)) : "",
        });
      };
      frame = requestAnimationFrame(loop);
      cleanUp = () => observer.disconnect();
    }).catch(() => alive && setFailed(true));

    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      cleanUp();
    };
  }, []);

  const isPlaying = Boolean(run) && !paused;
  useEffect(() => {
    if (!isPlaying) return undefined;
    const onKey = (event) => {
      if (!["Space", "ArrowUp", "KeyW"].includes(event.code) || event.target.closest?.("button, a")) return;
      event.preventDefault();
      if (!event.repeat) press.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isPlaying]);

  if (failed) return <p role="alert" className="grid size-full place-items-center p-6 text-center">{t("gameLoadFailed")}</p>;
  return (
    <canvas
      ref={canvasRef}
      className="block size-full"
      role="img"
      aria-label={t("gameCanvasLabel")}
      onPointerDown={(event) => event.button === 0 && press.current()}
    />
  );
};

export default RunnerCanvas;
