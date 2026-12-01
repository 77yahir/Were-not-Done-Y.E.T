import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { getCommunityLibrary } from "../../services/communities";
import { requestBorrow } from "../../services/borrowing";

import GameTile from "../games/GameTile";
import GameDetailsModal from "../games/GameDetailsModal";
import { gameSummary } from "../games/gameDetails";

import Avatar from "../ui/Avatar";
import Button from "../ui/Button";
import Notice from "../ui/Notice";
import Panel from "../ui/Panel";
import Pill from "../ui/Pill";
import { IconLibrary, IconMeeple } from "../ui/icons";
import { gameGridClass } from "../ui/styles";

export default function GroupLibrary({
  groupId,
  currentUserId
}) {
  const [games, setGames] = useState([]);
  const [openGame, setOpenGame] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requestingId, setRequestingId] = useState(null);
  const [requestError, setRequestError] = useState("");
  const [message, setMessage] = useState("");
  const [requestedIds, setRequestedIds] = useState([]);

  useEffect(() => {
    let active = true;

    async function loadLibrary() {
      setLoading(true);
      setError("");
      setGames([]);
      setOpenGame(null);
      setRequestedIds([]);

      try {
        const result = await getCommunityLibrary(groupId);

        if (active) {
          setGames(result.games ?? []);
        }
      } catch (err) {
        if (active) {
          setError(
            err.status === 403
              ? "Only approved members can view this library"
              : "Unable to load the community library"
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadLibrary();

    return () => {
      active = false;
    };
  }, [groupId]);

  function handleOpen(game) {
    setRequestError("");
    setMessage("");
    setOpenGame(game);
  }

  async function handleRequest(game) {
    if (
      requestingId !== null ||
      !game.is_available ||
      game.owner_user_id === currentUserId ||
      requestedIds.includes(game.library_item_id)
    ) {
      return;
    }

    setRequestingId(game.library_item_id);
    setRequestError("");
    setMessage("");

    try {
      await requestBorrow(game.library_item_id);

      setRequestedIds((current) => [
        ...current,
        game.library_item_id
      ]);

      setMessage(`Request sent to ${game.owner_username}`);
    } catch (err) {
      if (err.status === 409) {
        setRequestError(
          "This game is unavailable or you already requested it"
        );
      } else if (err.status === 403) {
        setRequestError(
          "You are not allowed to borrow this game"
        );
      } else {
        setRequestError("Could not send borrow request");
      }
    } finally {
      setRequestingId(null);
    }
  }

  return (
    <Panel
      title="Group Library"
      icon={<IconLibrary className="size-5" />}>
      {loading && <Notice>Loading community games...</Notice>}

      {error && <Notice tone="error">{error}</Notice>}

      {!loading && !error && games.length === 0 && (
        <div className="flex flex-col items-center gap-2 py-8 text-center">
          <IconMeeple className="size-10 text-parchment-400" />
          <Notice>No games in this community yet</Notice>
        </div>
      )}

      {!loading && !error && games.length > 0 && (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-ink-700">
            {games.length} game copies from community members
          </p>

          <div className={gameGridClass}>
            {games.map((game) => (
              <div
                key={game.library_item_id}
                className="flex flex-col gap-2">
                <GameTile
                  title={game.title}
                  imageUrl={game.image_url}
                  summary={gameSummary(game)}
                  status={
                    <Pill
                      tone={
                        game.is_available ? "green" : "red"
                      }>
                      {game.is_available
                        ? "Available"
                        : "Unavailable"}
                    </Pill>
                  }
                  onOpen={() => handleOpen(game)}
                />

                <div className="flex items-center gap-2 px-1">
                  <Avatar
                    name={game.owner_username}
                    avatarId={game.owner_avatar_id}
                    size="sm"
                  />

                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-ink-700">
                      Owned by
                    </p>

                    <p
                      className="truncate text-sm font-semibold"
                      title={game.owner_username}>
                      {game.owner_user_id === currentUserId
                        ? "You"
                        : game.owner_username}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {openGame && (
        <GameDetailsModal
          game={openGame}
          onClose={() => {
            if (requestingId === null) {
              setOpenGame(null);
            }
          }}>
          <div className="flex flex-col gap-3 border-t border-parchment-300 pt-4">
            <p className="font-bold">Game Owner</p>

            <Link
              to={`/users/${openGame.owner_user_id}`}
              state={{
                from: `/communities/${groupId}`
              }}
              className="flex items-center gap-3 rounded-xl bg-parchment-200 p-3 hover:bg-parchment-300">
              <Avatar
                name={openGame.owner_username}
                avatarId={openGame.owner_avatar_id}
                size="md"
              />

              <div className="min-w-0">
                <p className="font-bold wrap-anywhere">
                  {openGame.owner_username}
                </p>

                <p className="text-sm text-ink-700">
                  {openGame.owner_user_id === currentUserId
                    ? "Your game"
                    : "View profile"}
                </p>
              </div>
            </Link>

            <Pill
              tone={openGame.is_available ? "green" : "red"}>
              {openGame.is_available
                ? "Available to borrow"
                : "Currently unavailable"}
            </Pill>

            {requestError && (
              <Notice tone="error">{requestError}</Notice>
            )}

            {message && (
              <Notice tone="success">{message}</Notice>
            )}

            {openGame.owner_user_id !== currentUserId && (
              <Button
                type="button"
                disabled={
                  !currentUserId ||
                  !openGame.is_available ||
                  requestingId !== null ||
                  requestedIds.includes(
                    openGame.library_item_id
                  )
                }
                onClick={() => handleRequest(openGame)}>
                {requestingId === openGame.library_item_id
                  ? "Requesting..."
                  : requestedIds.includes(
                        openGame.library_item_id
                      )
                    ? "Request Sent"
                    : !openGame.is_available
                      ? "Unavailable"
                      : "Request to Borrow"}
              </Button>
            )}
          </div>
        </GameDetailsModal>
      )}
    </Panel>
  );
}
