// The 3D shop: an arc of lit arches seen from one spot. This file is the page around the canvas:
// which arch the visitor is at, what they picked, keys, swipes and buttons.
import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useProgress } from "@react-three/drei";
import CartDropdown from "../cart-dropdown/cart-dropdown.component";
import Scene from "./scene";
import SceneBoundary from "./scene-boundary.component";
import ShowroomPanel from "./showroom-panel.component";
import { QUALITY, detectTier } from "./quality";
import logo from "../../assets/logo.png";
import { CartContext } from "../../context/cart.context";
import { useGameConfig } from "../../hooks/useGameConfig.hook";
import { useLocale } from "../../context/locale.context";
import { SHOP_MODE, useShopMode } from "../../hooks/useShopMode.hook";
import { categoryTitle } from "../../utils/category.utils";
import { productTitle } from "../../utils/product.utils";
import { buildStations, placeBottles, placeGifts } from "../../utils/shop3d/stations";
import "./showroom.css";

const INTRO_MS = 4200;
export const VISITED_KEY = "showroom_visited";

const Curtain = ({ open }) => {
  const { t } = useLocale();
  const { progress } = useProgress();
  return (
    <p className="showroom-curtain" data-open={open} role="status">
      {!open && <span className="tabular-nums">{t("openingShop")} {Math.round(progress)}%</span>}
    </p>
  );
};

const Showroom = ({ products, theme, seasonProducts }) => {
  const { t, locale } = useLocale();
  const { cartItems, isCartOpen, toggleIsCartOpen } = useContext(CartContext);
  const { setMode } = useShopMode();
  const { enabled: hasGame } = useGameConfig();
  const navigate = useNavigate();

  const [tier, setTier] = useState(() => detectTier(window));
  const quality = QUALITY[tier];
  const reduce = useMemo(() => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || false, []);
  const motion = useRef({ born: null, yaw: 0, dragged: false });

  const stations = useMemo(() => buildStations({ products, theme, picks: seasonProducts }), [products, theme, seasonProducts]);
  const last = stations.length - 1;
  const home = Math.max(0, stations.findIndex((station) => station.id === (theme ? "season" : "best")));

  const [index, setIndex] = useState(home);
  const [overview, setOverview] = useState(true);
  const [intro, setIntro] = useState(() => quality.intro && !reduce && !localStorage.getItem(VISITED_KEY));
  const [ready, setReady] = useState(false);
  const [pages, setPages] = useState({});
  const [pickedId, setPickedId] = useState(null);

  // The goods standing in each arch right now.
  const shown = useMemo(
    () => stations.map((station) => ({
      ...station,
      slots: station.groups ? placeGifts(station.groups) : placeBottles(station.pages[(pages[station.id] || 0) % station.pages.length]),
    })),
    [stations, pages]
  );
  const station = shown[index];
  const picked = (!overview && station?.slots.find((slot) => slot.id === pickedId)) || null;

  const go = (i) => {
    localStorage.setItem(VISITED_KEY, "1");
    setPickedId(null);
    setIntro(false);
    setOverview(false);
    setIndex(Math.min(Math.max(i, 0), last));
  };
  const pick = (slot) => {
    motion.current.yaw = 0;
    motion.current.dragged = false;
    setPickedId(slot.id);
  };
  const turnPage = () => {
    setPickedId(null);
    setPages((current) => ({ ...current, [station.id]: (current[station.id] || 0) + 1 }));
  };
  const showOverview = () => {
    setPickedId(null);
    setOverview(true);
  };
  const leave = () => {
    setMode(SHOP_MODE.CLASSIC);
    navigate(`/${locale}`);
  };

  useEffect(() => {
    if (!intro || !ready) return undefined;
    const timer = setTimeout(() => go(home), INTRO_MS);
    return () => clearTimeout(timer);
  }, [intro, ready]);

  useEffect(() => {
    if (!ready || isCartOpen) return undefined;
    const onKey = (event) => {
      if (intro) return go(home);
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (step) go(overview ? index : index + step);
      if (event.key === "Escape") picked ? setPickedId(null) : showOverview();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Keep the current tab in view on narrow screens.
  const tabs = useRef(null);
  useEffect(() => {
    const bar = tabs.current, tab = bar?.querySelector('[aria-current="true"]');
    if (tab) bar.scrollTo?.({ left: tab.offsetLeft - (bar.clientWidth - tab.offsetWidth) / 2, behavior: reduce ? "auto" : "smooth" });
  }, [index, overview, ready, intro, picked]);

  // A swipe over the room changes arch; the same drag turns a picked bottle.
  const drag = useRef(null);
  const onPointerDown = (event) => {
    drag.current = { start: event.clientX, last: event.clientX, onScene: event.target.tagName === "CANVAS" };
    if (intro && ready) go(home);
  };
  const onPointerMove = (event) => {
    const d = drag.current;
    if (!d?.onScene || !picked || Math.abs(event.clientX - d.start) < 5) return;
    motion.current.dragged = true;
    motion.current.yaw += (event.clientX - d.last) * 0.012;
    d.last = event.clientX;
  };
  const onPointerUp = (event) => {
    const d = drag.current;
    drag.current = null;
    if (d?.onScene && !picked && !overview && Math.abs(event.clientX - d.start) > 60) go(index + (event.clientX < d.start ? 1 : -1));
  };

  const failure = (message) => (
    <div className="grid h-full place-items-center p-6 text-center">
      <div role="alert">
        <p className="mb-5">{message}</p>
        <button type="button" className="brand-button" onClick={leave}>{t("shop2D")}</button>
      </div>
    </div>
  );
  if (!stations.length) return <div className="showroom">{failure(t("productsLoadFailed"))}</div>;

  const textKey = station.id === "season" ? `season_${theme}` : `station_${station.id}`;
  const tabKey = ({ id }) => (id === "season" ? `season_${theme}_tab` : `station_${id}_tab`);
  const slotName = ({ product, group }) =>
    product ? [productTitle(product), product.vol].filter(Boolean).join(" ") : group.category ? categoryTitle(group.category) : t("otherProducts");
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const browsing = ready && !intro;

  return (
    <div className={`showroom${picked ? " showroom-holding" : ""}`}>
      <SceneBoundary fallback={failure(t("shop3dFailed"))}>
        <div className="h-full" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={() => { drag.current = null; }}>
          <Scene
            quality={quality} reduce={reduce} motion={motion} theme={theme} home={home}
            stations={shown} index={index} overview={overview} intro={intro} picked={picked}
            onPick={pick} onGo={go} onMiss={() => setPickedId(null)} onReady={() => setReady(true)} onSlow={() => setTier("low")}
          />
        </div>
        <Curtain open={ready} />

        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-3 md:px-6 md:py-4 [&>*]:pointer-events-auto">
          <img className="-my-6 -ml-4 h-[92px] md:h-[118px]" src={logo} alt="JagerTheJager Shop" />
          <div className="flex gap-1.5 md:gap-2.5">
            {intro && ready && <button type="button" className="showroom-pill" onClick={() => go(home)}>{t("skip")}</button>}
            {browsing && !overview && !picked && <button type="button" className="showroom-pill" onClick={showOverview}>{t("overview")}</button>}
            <button type="button" className="showroom-pill" onClick={leave}>{t("shop2D")}</button>
            <button type="button" className="showroom-pill" onClick={toggleIsCartOpen}>
              {t("cart")}
              {cartCount > 0 && (
                <span className="grid h-[22px] min-w-[22px] place-items-center rounded-full bg-mainOrange text-xs font-bold text-onAccent">{cartCount}</span>
              )}
            </button>
          </div>
        </div>

        {browsing && !picked && hasGame && (
          <button type="button" className="showroom-pill absolute right-3 top-[68px] text-[#ffc65a] md:right-6 md:top-[76px]" onClick={() => navigate(`/${locale}/game`)}>{t("gameNav")}</button>
        )}

        {browsing && !picked && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3.5 flex flex-col gap-3.5 md:inset-x-6 md:bottom-6 md:flex-row md:items-end md:justify-between md:gap-6 [&>*]:pointer-events-auto">
            <div className="px-4 md:px-0">
              <h1 className="section-title">{t(overview ? "overviewTitle" : `${textKey}_title`)}</h1>
              <p className="mt-2 max-w-[36ch] text-[15px] text-soft">{t(overview ? "overviewBody" : `${textKey}_body`)}</p>
              {!overview && station.pages?.length > 1 && (
                <button type="button" className="showroom-pill mt-3" onClick={turnPage}>
                  {t("otherBottles")} <ion-icon name="arrow-forward-outline"></ion-icon>
                </button>
              )}
              {/* The same goods as in the canvas, for keyboards and screen readers. */}
              {!overview && (
                <ul aria-label={t("goodsHere")} className="sr-only focus-within:not-sr-only focus-within:mt-3 focus-within:flex focus-within:flex-wrap focus-within:gap-2">
                  {station.slots.map((slot) => (
                    <li key={slot.id}><button type="button" className="showroom-pill" onClick={() => pick(slot)}>{slotName(slot)}</button></li>
                  ))}
                </ul>
              )}
            </div>
            <nav ref={tabs} className="showroom-tabs" aria-label={t("displayAreas")}>
              {stations.map((item, i) => (
                <button key={item.id} type="button" aria-current={i === index && !overview} onClick={() => go(i)}>{t(tabKey(item))}</button>
              ))}
            </nav>
          </div>
        )}

        {picked && (
          <>
            <p className="showroom-pill pointer-events-none absolute left-1/2 top-[76px] -translate-x-1/2 text-soft md:bottom-7 md:left-6 md:top-auto md:translate-x-0">{t("dragToTurn")}</p>
            <ShowroomPanel key={picked.id} slot={picked} onClose={() => setPickedId(null)} />
          </>
        )}
      </SceneBoundary>
      <CartDropdown inStore />
    </div>
  );
};

export default Showroom;
