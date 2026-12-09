import { useEffect, useState } from "react";
import { getGames, removeGame } from "../../services/games.js";
import { IconMeeple } from "../ui/icons.jsx";
import Notice from "../ui/Notice.jsx";
import GameCard from "./GameCard.jsx";
import GameDetailsModal from "./GameDetailsModal.jsx";
import GameGrid from "./GameGrid.jsx";
import ListMessage from "./ListMessage.jsx";
import {
  getLibraryCacheKey,
  getCachedLibrary,
  cacheLibrary,
  clearLibraryCache
} from "../../services/libraryCache";

function GameList({ refreshVersion = 0 }) {
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(null);
  const [removingId, setRemovingId] = useState(null);
  const [openGame, setOpenGame] = useState(null);

  async function handleRemoveGame(libraryItemId) {
    setRemovingId(libraryItemId);
    setNotice(null);

    try {
      await removeGame(libraryItemId);
      clearLibraryCache();

      setGames((current) =>
        current.filter(
          (game) => game.library_item_id !== libraryItemId
        )
      );

      setNotice({
        tone: "success",
        text: "Game removed successfully"
      });
    } catch (error) {
      setNotice({
        tone: "error",
        text:
          error.status === 409
            ? "You can't remove a game while it's lent out or has a pending borrow request"
            : "Failed to remove game"
      });
      console.error(error);
    } finally {
      setRemovingId(null);
    }
  }

  useEffect(() => {
    let active = true;

    async function loadGames() {
      let cacheKey = null;

      try {
        cacheKey = await getLibraryCacheKey();

        if (!active) return;

        const cached =
          refreshVersion === 0
            ? getCachedLibrary(cacheKey)
            : null;

        if (cached !== null) {
          setGames(cached);
          setLoading(false);
          setRefreshing(true);
        }

        const result = await getGames();

        if (!active) return;

        // Do not save a response under a different session.
        const currentKey = await getLibraryCacheKey();

        if (!active || currentKey !== cacheKey) {
          return;
        }

        cacheLibrary(cacheKey, result.games);

        setGames(result.games);
        setError("");
      } catch (error) {
        if (active) {
          clearLibraryCache();
          setError("Failed to load games");
          console.error(error);
        }
      } finally {
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    }

    loadGames();

    return () => {
      active = false;
    };
  }, [refreshVersion]);

  if (loading) {
    return <ListMessage>Loading games...</ListMessage>;
  }

  if (error) {
    return <ListMessage tone="error">{error}</ListMessage>;
  }

  return (
    <>
      {refreshing && (
        <p role="status" className="text-xs text-ink-500">
          Updating collection...
        </p>
      )}

      {notice && (
        <Notice tone={notice.tone}>{notice.text}</Notice>
      )}

      {games.length === 0 ? (
        <ListMessage icon={<IconMeeple className="size-8" />}>
          No games yet
        </ListMessage>
      ) : (
        <GameGrid>
          {games.map((game) => (
            <GameCard
              key={game.library_item_id}
              game={game}
              onOpen={setOpenGame}
              onRemove={handleRemoveGame}
              isRemoving={removingId === game.library_item_id}
              disabled={refreshing}
            />
          ))}
        </GameGrid>
      )}

      {openGame && (
        <GameDetailsModal
          game={openGame}
          onClose={() => setOpenGame(null)}
        />
      )}
    </>
  );
}

export default GameList;
