import { useEffect, useState } from "react";
import {
  getBorrowedGames,
  requestGameReturn
} from "../../services/borrowing";
import GameDetailsModal from "../games/GameDetailsModal";
import { hideImage } from "../games/gameDetails";
import ListMessage from "../games/ListMessage";
import { IconMeeple } from "../ui/icons";
import Button from "../ui/Button";
import Notice from "../ui/Notice";
import Pill from "../ui/Pill";

// A due date like "Nov 20, 2026", in the viewer's time zone
function formatDueDate(dueAt) {
  return new Date(dueAt).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

function BorrowedList({ statuses = ["active", "overdue"] }) {
  const [borrowings, setBorrowings] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [openGame, setOpenGame] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [actionError, setActionError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const data = await getBorrowedGames();
        setBorrowings(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error(err);
        setError("Unable to load in borrowed games");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleReturnRequest() {
    if (
      !openGame ||
      processing ||
      openGame.return_requested_at ||
      !["active", "overdue"].includes(openGame.status)
    ) {
      return;
    }

    setProcessing(true);
    setActionError("");
    setMessage("");

    try {
      await requestGameReturn(openGame.borrowing_id);

      const requestedAt = new Date().toISOString();

      setBorrowings((current) =>
        current.map((loan) =>
          loan.borrowing_id === openGame.borrowing_id
            ? {
                ...loan,
                return_requested_at: requestedAt
              }
            : loan
        )
      );

      setOpenGame((current) => ({
        ...current,
        return_requested_at: requestedAt
      }));

      setMessage(
        "Return requested. The owner must confirm receiving the game."
      );
    } catch (err) {
      console.error(err);
      setActionError("Unable to request game return");
    } finally {
      setProcessing(false);
    }
  }

  const visible = borrowings.filter((b) =>
    statuses.includes(b.status)
  );

  if (loading) {
    return <ListMessage>Loading...</ListMessage>;
  }

  if (error) {
    return <ListMessage tone="error">{error}</ListMessage>;
  }

  if (visible.length === 0) {
    return <ListMessage>Nothing here yet</ListMessage>;
  }

  // On phones and tablets the list is at most about one screen tall.
  // On wide screens its panel shrinks to fit the sidebar. Either way
  // a long list scrolls inside it
  return (
    <>
      <ul className="bb-scrollbar -m-1 flex max-h-[max(10rem,calc(100vh-16rem))] flex-col gap-2 overflow-y-auto p-1 lg:max-h-none lg:min-h-0">
        {visible.map((b) => (
          <li
            key={b.borrowing_id}
            className="flex items-center gap-3 rounded-lg border border-parchment-300 bg-parchment-50 px-3 py-2 shadow-sm shadow-black/5">
            {/* The meeple shows when a game has no picture, or its
                picture fails to load and hides itself */}
            <span className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-md bg-parchment-200 text-wood-500">
              <IconMeeple className="size-5" />
              {b.library_item?.board_game?.image_url && (
                <img
                  src={b.library_item.board_game.image_url}
                  alt=""
                  loading="lazy"
                  onError={hideImage}
                  className="absolute inset-0 size-full bg-parchment-200 object-contain"
                />
              )}
            </span>

            <button
              type="button"
              onClick={() => {
                setActionError("");
                setMessage("");

                setOpenGame({
                  ...b.library_item?.board_game,
                  condition: b.library_item?.condition,
                  borrowing_id: b.borrowing_id,
                  status: b.status,
                  borrowed_at: b.borrowed_at,
                  due_at: b.due_at,
                  return_requested_at: b.return_requested_at,
                  early_return_requested_at:
                    b.early_return_requested_at
                });
              }}
              className="min-w-0 flex-1 cursor-pointer text-left">
              <span className="block font-display leading-snug font-bold wrap-anywhere">
                {b.library_item?.board_game?.title}
              </span>

              {b.due_at && (
                <span className="block text-xs text-ink-500">
                  Due {formatDueDate(b.due_at)}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>

      {openGame && (
        <GameDetailsModal
          game={openGame}
          onClose={() => {
            if (!processing) {
              setOpenGame(null);
            }
          }}>
          <section className="flex flex-col gap-3 rounded-xl border border-parchment-300 bg-parchment-100 p-4">
            <h4 className="font-display text-lg font-bold">
              Loan Information
            </h4>

            {openGame.due_at && (
              <div className="flex justify-between gap-3 text-sm">
                <span>Due date</span>
                <span className="font-bold">
                  {formatDueDate(openGame.due_at)}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <span className="text-sm">Status</span>

              <Pill
                tone={
                  openGame.status === "overdue"
                    ? "red"
                    : undefined
                }>
                {openGame.return_requested_at
                  ? "Awaiting return confirmation"
                  : openGame.status === "pending"
                    ? "Awaiting approval"
                    : openGame.status === "overdue"
                      ? "Overdue"
                      : "Currently borrowing"}
              </Pill>
            </div>

            {openGame.early_return_requested_at &&
              !openGame.return_requested_at && (
                <Notice>
                  The owner has requested this game back.
                </Notice>
              )}

            {actionError && (
              <Notice tone="error">{actionError}</Notice>
            )}

            {message && (
              <Notice tone="success">{message}</Notice>
            )}

            {["active", "overdue"].includes(
              openGame.status
            ) && (
              <Button
                type="button"
                disabled={
                  processing ||
                  Boolean(openGame.return_requested_at)
                }
                onClick={handleReturnRequest}>
                {processing
                  ? "Requesting..."
                  : openGame.return_requested_at
                    ? "Return Requested"
                    : "Return Game"}
              </Button>
            )}
          </section>
        </GameDetailsModal>
      )}
    </>
  );
}

export default BorrowedList;
