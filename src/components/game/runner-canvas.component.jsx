import { useEffect, useRef, useState } from "react";
import { useLocale } from "../../context/locale.context";
import { TICKS_PER_SECOND, createGame, step } from "../../utils/game/engine";
import { setMusicParty } from "../../utils/game/music";
import { createPainter, loadArt } from "../../utils/game/painter";
import { play } from "../../utils/game/sound";

const STEP = 1 / TICKS_PER_SECOND;
const MAX_CATCH_UP = 0.1; // after a stutter the game slows down instead of jumping ahead
const RESUME_SECONDS = 3;
const IDLE_SPEED = 260; // the runner jogs behind the menu
const HIT_STOP = 0.09; // the picture freezes for a moment on a hit, so it is felt
const CHEER_EVERY = 500;
const TRAIL = { length: 5, every: 3 };

// The moving picture. `run` ({ seed }) is the game being played, or null behind the menu. A new
// object starts a new game; a new `theme` starts everything again, so it must not change during one.
// `onFrame(game)` is called for every picture, so it must not set React state.
// `onOver({ score, presses, stats })` ends the game.
const RunnerCanvas = ({ run, runner, theme, paused, onFrame, onOver }) => {
  const { t } = useLocale();
  const canvasRef = useRef(null);
  const latest = useRef({});
  latest.current = { run, runner, paused, onFrame, onOver, t };
  const [failed, setFailed] = useState(false);
  const press = useRef(() => {});

  useEffect(() => {
    let alive = true, frame, cleanUp = () => {};
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || false;
    setFailed(false);

    loadArt(theme).then((art) => {
      if (!alive) return;
      const canvas = canvasRef.current;
      const painter = createPainter(canvas, art, { theme, reduce });
      const observer = new ResizeObserver(painter.resize);
      observer.observe(canvas);
      painter.resize();

      let current = null, game = null, before = null, presses = [], waiting = 0, effects = [], trail = [], banner = null;
      let last = performance.now() / 1000, left = 0, idle = 0, shake = 0, hold = 0, freeze = 0, landed = -9, wasPaused = false;

      press.current = () => {
        if (game && !game.over && !latest.current.paused && hold <= 0) waiting += 1;
      };

      const show = (event, time) => {
        const { t } = latest.current;
        const { type, points, prize, obstacle } = event;
        const feet = { x: game.distance / 100 + 103, y: game.y / 100 };
        const over = obstacle && { x: obstacle.x + 20, y: 60 };
        if (type === "jump") {
          play("jump");
          effects.push({ kind: "dust", ...feet, at: time, seed: game.tick });
        } else if (type === "land") {
          landed = time;
          effects.push({ kind: "dust", ...feet, y: 0, at: time, seed: game.tick });
        } else if (type === "prize") {
          const power = prize.kind === "magnet" || prize.kind === "heart";
          play(power ? "power" : prize.kind === "big" ? "big" : "prize");
          if (points) effects.push({ kind: "prize", text: `+${points}`, x: prize.x, y: prize.y, at: time });
          if (prize.kind === "magnet") banner = { text: t(`gameMagnet_${theme}`), at: time };
          if (prize.kind === "heart" && !points) banner = { text: t("gameHeart"), at: time };
        } else if (type === "party") {
          play("party");
          setMusicParty(true);
          banner = { text: t("gameParty"), small: t("gamePartyHelp"), at: time };
        } else if (type === "partyOver") setMusicParty(false);
        else if (type === "smash") {
          play("smash");
          shake = Math.max(shake, 0.5);
          effects.push({ kind: "smash", thing: obstacle.kind, ...over, at: time }, { kind: "prize", text: `+${points}`, ...over, at: time });
        } else if (type === "close") {
          play("close");
          effects.push({ kind: "close", text: `${t("gameClose")} +${points}`, x: feet.x, y: 120, at: time });
        } else if (type === "hit") {
          play("hit");
          shake = 1;
          freeze = reduce ? 0 : HIT_STOP;
          navigator.vibrate?.(60);
        } else if (type === "over") {
          play("over");
          setMusicParty(false);
        }
      };

      const advance = (time) => {
        before = { distance: game.distance, y: game.y };
        const pressed = waiting > 0;
        if (pressed) {
          waiting -= 1;
          presses.push(game.tick + 1);
        }
        const { score } = game;
        step(game, pressed).forEach((event) => show(event, time));
        const cheer = Math.floor(game.score / CHEER_EVERY);
        if (cheer > Math.floor(score / CHEER_EVERY) && !(banner && time - banner.at < 0.9)) {
          play("milestone");
          banner = { text: `${(cheer * CHEER_EVERY).toLocaleString("vi-VN")} ${latest.current.t("gamePoints")}`, at: time };
        }
        if (game.tick % TRAIL.every === 0) trail = [...trail.slice(1 - TRAIL.length), { run: game.distance / 100, y: game.y / 100 }];
        if (game.over) latest.current.onOver?.({ score: game.score, presses, stats: game.stats });
      };

      const loop = (now) => {
        frame = requestAnimationFrame(loop);
        const time = now / 1000;
        const passed = Math.min(Math.max(time - last, 0), MAX_CATCH_UP);
        last = time;
        const { run, runner, paused, onFrame } = latest.current;

        if (run !== current) {
          current = run;
          game = run && createGame(run.seed);
          before = game && { distance: 0, y: 0 };
          [presses, waiting, effects, trail, banner, left, hold, freeze, wasPaused] = [[], 0, [], [], null, 0, 0, 0, false];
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
        else if (freeze > 0) freeze -= passed;
        else if (!paused && !game.over) {
          left += passed;
          while (left >= STEP && !game.over && freeze <= 0) {
            left -= STEP;
            advance(time);
          }
        }
        onFrame?.(game);
        // Between two steps, so it stays smooth on fast screens.
        const part = game.over ? 1 : Math.min(1, left / STEP);
        const y = Math.max(0, before.y + (game.y - before.y) * part) / 100;
        // Longer on the way up, flatter for a moment after landing.
        const squash = time - landed < 0.14 ? 0.9 + ((time - landed) / 0.14) * 0.1 : 1;
        painter.draw({
          game, runner, time, effects, trail, banner, shake, y,
          run: (before.distance + (game.distance - before.distance) * part) / 100,
          stretch: reduce ? 1 : y > 0 ? 1 + Math.max(-0.03, game.vy / 16000) : squash,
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
  }, [theme]);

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
