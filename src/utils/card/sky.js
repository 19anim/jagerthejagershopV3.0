// What moves in the air of a card: fireworks on the canvas behind it, petals of mai on the one in front.
// Plain 2D drawing, so it also runs where there is no WebGL. Without a canvas nothing is drawn.
import blossom from "../../assets/thiep/bong-mai.webp";
import petal from "../../assets/season/petal.webp";

const COLOURS = [["#ffd76a", "#fff3c4"], ["#ff5a4a", "#ffc2a8"], ["#ff6fa8", "#ffd3e4"], ["#ffb02e", "#fff0b8"], ["#62e0c2", "#e4fff6"]];
const between = (a, b) => a + Math.random() * (b - a);
const picture = (src) => Object.assign(new Image(), { src });

export const createSky = (behind, front, { onBurst = () => {} } = {}) => {
  const back = behind.getContext?.("2d"), air = front.getContext?.("2d");
  if (!back || !air) return { setNight: () => {}, scatter: () => {}, stop: () => {} };
  const pictures = [petal, petal, petal, blossom].map(picture);
  let wide = 0, high = 0, night = false, frame, last = performance.now(), nextShell = 0;
  let petals = [], sparks = [], rockets = [];

  const fit = () => {
    const { clientWidth, clientHeight } = front;
    [wide, high] = [clientWidth, clientHeight];
    [[behind, back, 1], [front, air, Math.min(window.devicePixelRatio || 1, 2)]].forEach(([canvas, c, sharp]) => {
      canvas.width = wide * sharp;
      canvas.height = high * sharp;
      c.setTransform(sharp, 0, 0, sharp, 0, 0);
    });
  };
  const newPetal = (y = -30) => {
    const near = Math.random() ** 1.6; // most of them are far away
    return { x: between(-0.1, 1.05) * wide, y, near, size: 9 + near * 19, turn: between(0, 6), spin: between(-1, 1), flip: between(0, 6), own: between(0, 6), vx: 0, vy: 0, look: pictures[Math.floor(Math.random() * 4)] };
  };

  const shoot = () => {
    const x = between(0.1, 0.9) * wide, top = between(0.08, 0.36) * high;
    rockets.push({ x, y: high * 0.72, from: high * 0.72, top, age: 0, long: between(0.7, 1) });
  };
  const burst = ({ x, y }) => {
    const [main, light] = COLOURS[Math.floor(Math.random() * COLOURS.length)], kind = Math.random();
    const reach = Math.min(wide, high) * between(0.28, 0.46), count = wide < 700 ? 64 : 96;
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2 + between(-0.05, 0.05), ring = kind < 0.25 ? 1 : Math.sqrt(Math.random()) * 0.95 + 0.05;
      sparks.push({ x, y, vx: Math.cos(a) * reach * ring, vy: Math.sin(a) * reach * ring, age: 0, long: kind > 0.7 ? between(1.6, 2.4) : between(1, 1.6), fall: kind > 0.7 ? 0.16 : 0.09, colour: i % 5 ? main : light });
    }
    onBurst();
  };

  const drawFireworks = (dt, now) => {
    if (night && now > nextShell) {
      shoot();
      if (Math.random() < 0.35) shoot();
      nextShell = now + between(900, 2300);
    }
    if (!sparks.length && !rockets.length) {
      back.clearRect(0, 0, wide, high);
      return;
    }
    back.globalCompositeOperation = "destination-out"; // what was drawn before fades, which leaves the trails
    back.fillStyle = `rgba(0,0,0,${1 - Math.exp(-dt * 9)})`;
    back.fillRect(0, 0, wide, high);
    back.globalCompositeOperation = "lighter";
    rockets = rockets.filter((one) => {
      one.age += dt / one.long;
      const t = Math.min(1, one.age);
      one.y = one.from + (one.top - one.from) * (1 - (1 - t) ** 2);
      back.globalAlpha = 0.9;
      back.fillStyle = "#ffdf9c";
      back.fillRect(one.x - 1, one.y, 2, 6);
      if (t < 1) return true;
      burst(one);
      return false;
    });
    const slow = Math.exp(-dt * 2.6);
    sparks = sparks.filter((one) => {
      one.age += dt / one.long;
      if (one.age >= 1) return false;
      one.vx *= slow;
      one.vy = one.vy * slow + high * one.fall * dt;
      const x = one.x + one.vx * dt * 1.9, y = one.y + one.vy * dt * 1.9;
      back.globalAlpha = one.age > 0.6 ? Math.random() * (1 - one.age) * 2.2 : 1;
      back.strokeStyle = one.colour;
      back.lineWidth = 2.2 * (1 - one.age * 0.6);
      back.beginPath();
      back.moveTo(one.x, one.y);
      back.lineTo(x, y);
      back.stroke();
      [one.x, one.y] = [x, y];
      return true;
    });
    back.globalAlpha = 1;
  };

  const drawPetals = (dt, now) => {
    const many = Math.round(Math.min(30, 12 + wide / 70) * (night ? 0.6 : 1));
    while (petals.length < many) petals.push(newPetal(between(-0.5, 0) * high));
    air.clearRect(0, 0, wide, high);
    petals = petals.filter((one) => {
      const wind = Math.sin(now / 2600 + one.own) * 16 - 12;
      one.vx *= Math.exp(-dt * 1.7);
      one.vy *= Math.exp(-dt * 1.7);
      one.x += (wind * (0.5 + one.near) + one.vx) * dt;
      one.y += ((26 + one.near * 46) + one.vy) * dt;
      one.turn += one.spin * dt;
      one.flip += dt * (0.9 + one.near);
      if (one.y > high + 40) return false;
      if (one.look.naturalWidth) {
        air.save();
        air.translate(one.x, one.y);
        air.rotate(one.turn);
        air.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(one.flip)));
        air.globalAlpha = 0.6 + one.near * 0.4;
        air.drawImage(one.look, -one.size / 2, -one.size / 2, one.size, one.size);
        air.restore();
      }
      return true;
    });
  };

  const loop = (now) => {
    frame = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    drawFireworks(dt, now);
    drawPetals(dt, now);
  };
  fit();
  for (let i = 0; i < 12; i += 1) petals.push(newPetal(between(0, 1) * high));
  const observer = new ResizeObserver(fit);
  observer.observe(front);
  frame = requestAnimationFrame(loop);

  return {
    setNight: (next) => {
      night = next;
      if (!night) [sparks, rockets] = [[], []];
    },
    // The flower that closes the envelope falls apart.
    scatter: (x, y) => {
      for (let i = 0; i < 26; i += 1) {
        const a = between(0, Math.PI * 2), hard = between(60, 340);
        petals.push({ ...newPetal(), x, y, vx: Math.cos(a) * hard, vy: Math.sin(a) * hard - 120, look: pictures[i % 3] });
      }
    },
    stop: () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    },
  };
};
