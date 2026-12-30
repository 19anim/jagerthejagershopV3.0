import { tetAnimal } from "../../utils/shop3d/themes";
import mai from "../../assets/season/mai.webp";
import lantern from "../../assets/season/lantern.webp";
import petal from "../../assets/season/petal.webp";
import goat from "../../assets/season/goat.webp";
import garland from "../../assets/season/garland.webp";
import baubleOrange from "../../assets/season/bauble-orange.webp";
import baubleGold from "../../assets/season/bauble-gold.webp";
import baubleRed from "../../assets/season/bauble-red.webp";
import fullMoon from "../../assets/season/full-moon.webp";
import starRed from "../../assets/season/star-red.webp";
import starGreen from "../../assets/season/star-green.webp";
import pumpkin from "../../assets/season/pumpkin.webp";
import branch from "../../assets/season/branch.webp";
import "./season.css";

// Add next year's cut-out here. A year without one shows the tree and lanterns only,
// never last year's animal.
const MASCOTS = { goat };

const range = (count) => Array.from({ length: count }, (_, i) => i);

const TetHero = ({ now }) => {
  const animal = tetAnimal(now);
  return (
    <>
      <img className="season-mai" src={mai} alt="" />
      <img className="season-lantern season-lantern-near" src={lantern} alt="" />
      <img className="season-lantern season-lantern-far" src={lantern} alt="" />
      {MASCOTS[animal] && <img className="season-mascot" data-animal={animal} src={MASCOTS[animal]} alt="" />}
      {range(9).map((i) => (
        <img key={i} className="season-petal" style={{ "--i": i, "--x": `${(i * 37) % 100}%` }} src={petal} alt="" />
      ))}
    </>
  );
};

const ChristmasHero = () => (
  <>
    <img className="season-garland season-garland-left" src={garland} alt="" />
    <img className="season-garland season-garland-right" src={garland} alt="" />
    <img className="season-bauble season-bauble-orange" src={baubleOrange} alt="" />
    <img className="season-bauble season-bauble-gold" src={baubleGold} alt="" />
    <img className="season-bauble season-bauble-red" src={baubleRed} alt="" />
    {range(16).map((i) => (
      <i key={i} className="season-snow" style={{ "--i": i, "--x": `${(i * 29) % 100}%` }} />
    ))}
  </>
);

const MidautumnHero = () => (
  <>
    <img className="season-moon" src={fullMoon} alt="" />
    <img className="season-lantern season-lantern-near" src={starRed} alt="" />
    <img className="season-lantern season-lantern-far season-star-far" src={starGreen} alt="" />
  </>
);

const HalloweenHero = () => (
  <>
    <img className="season-branch" src={branch} alt="" />
    <img className="season-pumpkin season-pumpkin-near" src={pumpkin} alt="" />
    <img className="season-pumpkin season-pumpkin-far" src={pumpkin} alt="" />
  </>
);

const HERO = { tet: TetHero, christmas: ChristmasHero, midautumn: MidautumnHero, halloween: HalloweenHero };

export const HeroDecor = ({ theme, now }) => {
  const Art = HERO[theme];
  return Art ? <div className="season-decor" aria-hidden="true"><Art now={now} /></div> : null;
};

const CORNER = { tet: mai, christmas: garland, midautumn: fullMoon, halloween: branch };

export const HeaderDecor = ({ theme }) => {
  const art = CORNER[theme];
  return art ? <img className={`season-corner season-corner-${theme}`} src={art} alt="" aria-hidden="true" /> : null;
};
