import { useLocale } from "../../context/locale.context";

// The best players of the week. `invite` is a text for guests, or true for the usual one. `board` is { rows: [{ name, score, isMe }], rank, best } or null.
const NightBoard = ({ board, title = "nightBoard", invite }) => {
  const { t } = useLocale();
  if (!board) return null;
  const { rows, rank, best } = board;
  const isListed = rows.some(({ isMe }) => isMe);
  return (
    <section className="night-board" aria-labelledby="night-board">
      <h2 id="night-board">{t(title)}</h2>
      {rows.length === 0 ? (
        <p>{t("nightBoardEmpty")}</p>
      ) : (
        <ol>
          {rows.map(({ name, score, isMe }, i) => (
            <li key={i} data-me={Boolean(isMe)}><b>{i + 1}</b><span>{isMe ? t("nightMe") : name}</span><span>{score.toLocaleString("vi-VN")}</span></li>
          ))}
          {rank && !isListed && <li data-me="true"><b>{rank}</b><span>{t("nightMe")}</span><span>{best.toLocaleString("vi-VN")}</span></li>}
        </ol>
      )}
      {invite && <p>{t(invite === true ? "nightBoardInvite" : invite)}</p>}
    </section>
  );
};

export default NightBoard;
