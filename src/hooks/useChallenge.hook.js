import { useCallback, useEffect, useState } from "react";
import { gameApi } from "../services/game.api";
import { openChallenge } from "../utils/lion/challenge";

const NONE = { status: "none", rival: null, name: "" };

// The friend's climb behind a shared link. `status`: "none" without a key, "loading", "ready" with a
// `rival` to climb against, "gone" when it has ended, "changed" when today's rules no longer give it the
// same score, "failed" when the server did not answer (try `reload`).
export const useChallenge = (key) => {
  const [answer, setAnswer] = useState(key ? { ...NONE, status: "loading" } : NONE);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    if (!key) {
      setAnswer(NONE);
      return undefined;
    }
    let alive = true;
    setAnswer({ ...NONE, status: "loading" });
    gameApi.challenge(key).then((sent) => {
      const rival = openChallenge(sent);
      return { status: rival ? "ready" : "changed", rival, name: String(sent?.name || "") };
    }).catch((error) => ({ ...NONE, status: [400, 404].includes(error.response?.status) ? "gone" : "failed" }))
      .then((next) => alive && setAnswer(next));
    return () => {
      alive = false;
    };
  }, [key, tries]);

  const reload = useCallback(() => setTries((n) => n + 1), []);
  return { ...answer, reload };
};
