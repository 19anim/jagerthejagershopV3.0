import deer from "../../assets/game/deer.webp";
import goat from "../../assets/game/goat.webp";
import gold from "../../assets/game/gold.webp";
import "./runner-image.css";

// width / height of one of the nine frames in each sheet
const SHEETS = { deer: [deer, 260 / 322], goat: [goat, 260 / 276], gold: [gold, 260 / 322] };

// One frame of the runner, or the whole gallop when `running`. The sheet is moved with a transform,
// which costs the browser next to nothing.
const RunnerImage = ({ name, running = false, className = "" }) => {
  const [src, ratio] = SHEETS[name];
  return (
    <span className={`runner-image ${className}`} style={{ aspectRatio: ratio }} data-running={running} aria-hidden="true">
      <img src={src} alt="" />
    </span>
  );
};

export default RunnerImage;
