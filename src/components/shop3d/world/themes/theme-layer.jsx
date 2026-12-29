import Tet from "./tet";
import Christmas from "./christmas";
import MidAutumn from "./midautumn";
import Halloween from "./halloween";
import StaticColliders from "../static-colliders";
import { THEME_COLLIDERS } from "../../../../utils/shop3d/layout";

const LAYERS = { tet: Tet, christmas: Christmas, midautumn: MidAutumn, halloween: Halloween };

// Mounts the decor for the active seasonal theme (and its floor props' colliders), or nothing.
const ThemeLayer = ({ theme }) => {
  const Layer = LAYERS[theme];
  if (!Layer) return null;
  return (
    <>
      <Layer />
      <StaticColliders boxes={THEME_COLLIDERS[theme]} />
    </>
  );
};

export default ThemeLayer;
