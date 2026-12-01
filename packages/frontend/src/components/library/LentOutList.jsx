import { useEffect, useState } from "react";
import {
  getMyLending,
  markReturned,
  respondToBorrowRequest,
  requestEarlyReturn
} from "../../services/borrowing";

import { gameSummary } from "../games/gameDetails";
import GameDetailsModal from "../games/GameDetailsModal";
import GameRow from "../games/GameRow";
import GameRows from "../games/GameRows";
import ListMessage from "../games/ListMessage";
import Button from "../ui/Button";
import Notice from "../ui/Notice";
import Pill from "../ui/Pill";

function formatDate(value) {
  if (!value) return "Not specified";

  return new Date(value).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

function LentOutList({
  statuses = ["active", "overdue"],
  refreshVersion = 0,
  onChanged
}) {
  const [lending, setLending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openGame, setOpenGame] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError("");

      try {
        const data = await getMyLending();

        if (active) {
          setLending(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        console.error(err);

        if (active) {
          setError("Unable to load lending records");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [refreshVersion]);

  function handleOpen(game) {
    setActionError("");
    setOpenGame(game);
  }

  async function handleEarlyReturn() {
    if (
      !openGame ||
      processing ||
      openGame.early_return_requested_at ||
      openGame.return_requested_at ||
      !["active", "overdue"].includes(openGame.status)
    ) {
      return;
    }

    setProcessing(true);
    setActionError("");

    try {
      await requestEarlyReturn(openGame.borrowing_id);

      const requestedAt = new Date().toISOString();

      setLending((current) =>
        current.map((loan) =>
          loan.borrowing_id === openGame.borrowing_id
            ? {
                ...loan,
                early_return_requested_at: requestedAt
              }
            : loan
        )
      );

      setOpenGame((current) => ({
        ...current,
        early_return_requested_at: requestedAt
      }));
    } catch (err) {
      console.error(err);
      setActionError("Unable to request an early return");
    } finally {
      setProcessing(false);
    }
  }

  async function handleAction(action) {
    if (!openGame || processing) return;

    setProcessing(true);
    setActionError("");

    try {
      if (action === "returned") {
        await markReturned(openGame.borrowing_id);
      } else {
        await respondToBorrowRequest(
          openGame.borrowing_id,
          action
        );
      }

      setLending((current) =>
        current.map((loan) =>
          loan.borrowing_id === openGame.borrowing_id
            ? {
                ...loan,
                status:
                  action === "approved" ? "active" : action
              }
            : loan
        )
      );

      setOpenGame(null);
      onChanged?.();
    } catch (err) {
      console.error(err);

      setActionError(
        err.status === 409
          ? "This game is no longer available"
          : "Unable to update this borrowing record"
      );
    } finally {
      setProcessing(false);
    }
  }

  const visible = lending.filter((loan) =>
    statuses.includes(loan.status)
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

  return (
    <>
      <GameRows>
        {visible.map((loan) => (
          <GameRow
            key={loan.borrowing_id}
            title={loan.title}
            imageUrl={loan.image_url}
            summary={
              loan.status === "pending"
                ? `Requested by ${loan.borrower_username}`
                : `Lent to ${loan.borrower_username}`
            }
            onOpen={() => handleOpen(loan)}
          />
        ))}
      </GameRows>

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

            <div className="flex justify-between gap-3 text-sm">
              <span>Borrower</span>
              <span className="font-bold wrap-anywhere">
                {openGame.borrower_username}
              </span>
            </div>

            {openGame.status !== "pending" && (
              <div className="flex justify-between gap-3 text-sm">
                <span>Borrowed on</span>
                <span className="font-bold">
                  {formatDate(openGame.borrowed_at)}
                </span>
              </div>
            )}

            <div className="flex justify-between gap-3 text-sm">
              <span>Due date</span>
              <span className="font-bold">
                {formatDate(openGame.due_at)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm">Status</span>

              <Pill
                tone={
                  openGame.status === "overdue"
                    ? "red"
                    : openGame.status === "active"
                      ? "green"
                      : undefined
                }>
                {openGame.status === "pending"
                  ? "Awaiting approval"
                  : openGame.status === "overdue"
                    ? "Overdue"
                    : "On loan"}
              </Pill>
            </div>

            {openGame.return_requested_at && (
              <Notice tone="success">
                The borrower has requested to return this game.
                Confirm once you have received it.
              </Notice>
            )}

            {openGame.early_return_requested_at &&
              !openGame.return_requested_at && (
                <Notice>
                  An early return has been requested.
                </Notice>
              )}

            {actionError && (
              <Notice tone="error">{actionError}</Notice>
            )}

            {openGame.status === "pending" && (
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  disabled={processing}
                  onClick={() => handleAction("approved")}>
                  Approve
                </Button>

                <Button
                  type="button"
                  variant="secondary"
                  disabled={processing}
                  onClick={() => handleAction("declined")}>
                  Decline
                </Button>
              </div>
            )}

            {["active", "overdue"].includes(
              openGame.status
            ) && (
              <div className="flex flex-col gap-2">
                <Button
                  type="button"
                  disabled={processing}
                  onClick={() => {
                    if (
                      window.confirm(
                        "Confirm that you have received your game back?"
                      )
                    ) {
                      handleAction("returned");
                    }
                  }}>
                  {processing
                    ? "Updating..."
                    : openGame.return_requested_at
                      ? "Confirm Return"
                      : "Mark as Returned"}
                </Button>

                {!openGame.return_requested_at && (
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={
                      processing ||
                      Boolean(
                        openGame.early_return_requested_at
                      )
                    }
                    onClick={handleEarlyReturn}>
                    {openGame.early_return_requested_at
                      ? "Early Return Requested"
                      : "Request Early Return"}
                  </Button>
                )}
              </div>
            )}
          </section>
        </GameDetailsModal>
      )}
    </>
  );
}

export default LentOutList;
