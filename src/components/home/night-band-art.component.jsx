import guest from "../../assets/night/band-guest.webp";
import thing from "../../assets/night/band-thing.webp";

// A customer at the door, until the lamp blinks: the same moment of the game drawn twice.
const NightBandArt = () => (
  <div className="night-band-art" aria-hidden="true">
    <img src={guest} alt="" loading="lazy" width="1500" height="1000" />
    <img src={thing} alt="" loading="lazy" width="1500" height="1000" />
  </div>
);

export default NightBandArt;
