import { createContext, useContext } from "react";
import { QUALITY } from "./quality";

// What every part of the scene needs: the quality tier, whether to keep still, and `motion`,
// per-frame values kept out of React ({ born: when the show started, yaw, dragged }).
export const ShowroomContext = createContext({ quality: QUALITY.high, reduce: false, motion: { current: {} } });
export const useShowroom = () => useContext(ShowroomContext);
