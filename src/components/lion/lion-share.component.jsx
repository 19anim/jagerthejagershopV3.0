import { useEffect, useId, useState } from "react";
import { useLocale } from "../../context/locale.context";
import { errorText, gameApi } from "../../services/game.api";
import { NAME_LENGTH, challengeLink, nameProblem, readName, saveName, tidyName, verdictOf, withName } from "../../utils/lion/challenge";

// A phone has its own sheet for sending things; on a computer copying is quicker.
const hasSheet = () => Boolean(navigator.share) && Boolean(window.matchMedia?.("(pointer: coarse)")?.matches);

// Turns a finished climb into a link for a friend. `climb` is { seed, presses, skin, score, jump, ending,
// token }; `rival` is the friend whose challenge this answers, `name` what to call them.
const LionShare = ({ climb, rival, name: friend, isMain }) => {
  const { localize, t } = useLocale();
  const id = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState(readName);
  const [error, setError] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [link, setLink] = useState("");
  const [isCopied, setIsCopied] = useState(false);
  const [picture, setPicture] = useState(null); // { file, url }

  useEffect(() => () => picture && URL.revokeObjectURL(picture.url), [picture]);

  const points = climb.score.toLocaleString("vi-VN");
  const line = (rival ? t(`lionTease_${verdictOf(climb, rival)}`) : t("lionTease")).replace("{points}", points);

  const send = async (url) => {
    try {
      await navigator.share({ text: line, url });
    } catch (_error) {
      // closed again, or the phone wants another touch first: the buttons are still there
    }
  };
  const copy = async (url) => {
    try {
      await navigator.clipboard.writeText(`${line} ${url}`);
      setIsCopied(true);
    } catch (_error) {
      setIsCopied(false); // the link stands there to be copied by hand
    }
  };

  const create = async (event) => {
    event.preventDefault();
    const clean = tidyName(name), problem = nameProblem(clean);
    if (problem) return setError(t(problem));
    setError("");
    setIsSending(true);
    try {
      const { key } = await gameApi.shareClimb({ seed: climb.seed, presses: climb.presses, skin: climb.skin, name: clean, run: climb.token, from: rival?.key });
      saveName(clean);
      const url = challengeLink(localize("/game"), key);
      setLink(url);
      import("../../utils/lion/picture").then(({ drawPicture }) => drawPicture({ ...climb, name: clean, rival, friend, t })).then((file) => setPicture({ file, url: URL.createObjectURL(file) })).catch(() => {});
      await (hasSheet() ? send(url) : copy(url));
    } catch (failure) {
      setError(errorText(failure, t("gameServerFailed")));
    } finally {
      setIsSending(false);
    }
    return undefined;
  };

  const canSendPicture = picture && hasSheet() && navigator.canShare?.({ files: [picture.file] });
  const sendPicture = () => navigator.share({ files: [picture.file], text: `${line} ${link}` }).catch(() => {});

  if (!isOpen) {
    return (
      <button type="button" className={`${isMain ? "brand-button" : "brand-button-outline"} lion-dare w-full`} onClick={() => setIsOpen(true)}>
        {withName(t(rival ? "lionDareBack" : "lionDare"), friend || "")}
      </button>
    );
  }
  return (
    <section className="lion-share" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{withName(t(link ? "lionShareReady" : rival ? "lionDareBackTitle" : "lionDareTitle"), friend || "")}</h2>
      {link ? (
        <>
          <p role="status">{t(isCopied ? "lionShareCopied" : hasSheet() ? "lionShareSend" : "lionShareCopy")}</p>
          <blockquote>{line}</blockquote>
          <input type="text" className="lion-link" readOnly value={link} aria-label={t("lionShareLink")} onFocus={(event) => event.target.select()} />
          <div className="lion-share-buttons">
            {hasSheet() && <button type="button" className="brand-button" onClick={() => send(link)}>{t("lionShareSendButton")}</button>}
            <button type="button" className={hasSheet() ? "brand-button-outline" : "brand-button"} onClick={() => copy(link)}>{t(isCopied ? "lionShareCopiedButton" : "lionShareCopyButton")}</button>
          </div>
          {picture && (
            <figure>
              <img src={picture.url} alt={t("lionPictureAlt").replace("{points}", points)} width="1080" height="1350" />
              <figcaption>
                {canSendPicture && <button type="button" className="brand-button-outline" onClick={sendPicture}>{t("lionPictureSend")}</button>}
                <a className="brand-button-outline" href={picture.url} download={picture.file.name}>{t("lionPictureSave")}</a>
              </figcaption>
            </figure>
          )}
          <p className="lion-share-small">{t("lionShareDays")}</p>
        </>
      ) : (
        <form onSubmit={create} noValidate>
          <label htmlFor={`${id}-name`}>{t("lionNameLabel")}</label>
          <input id={`${id}-name`} type="text" value={name} maxLength={NAME_LENGTH} autoComplete="nickname" autoFocus aria-describedby={`${id}-help`} aria-invalid={Boolean(error)} onChange={(event) => { setName(event.target.value); setError(""); }} />
          <p id={`${id}-help`} className="lion-share-small" role={error ? "alert" : undefined} data-bad={Boolean(error)}>{error || t("lionNameHelp")}</p>
          <button type="submit" className="brand-button w-full" disabled={isSending}>{t(isSending ? "lionShareMaking" : "lionShareMake")}</button>
        </form>
      )}
    </section>
  );
};

export default LionShare;
