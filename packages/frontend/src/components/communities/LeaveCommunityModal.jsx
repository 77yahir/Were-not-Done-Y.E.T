import { useState } from "react";
import { leaveCommunity } from "../../services/communities";
import Modal from "../ui/Modal";
import Button from "../ui/Button";
import Notice from "../ui/Notice";

export default function LeaveCommunityModal({
  community,
  onClose,
  onLeft
}) {
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState("");

  function handleClose() {
    if (!leaving) {
      onClose();
    }
  }

  async function handleLeave() {
    if (leaving) return;

    setLeaving(true);
    setError("");

    try {
      await leaveCommunity(community.group_id);
      onLeft();
    } catch (err) {
      console.error(err);

      setError(
        err.status === 403
          ? "You are not allowed to leave this community"
          : "Failed to leave community"
      );
    } finally {
      setLeaving(false);
    }
  }

  return (
    <Modal title="Leave Community" onClose={handleClose}>
      <div className="flex flex-col gap-4">
        {error && <Notice tone="error">{error}</Notice>}

        <p>
          Are you sure you want to leave{" "}
          <strong>{community.name}</strong>?
        </p>

        <div className="rounded-xl border border-parchment-300 bg-parchment-100 p-4 text-sm text-ink-700">
          <p>
            You will lose access to the community's group
            library and group chat.
          </p>

          <p className="mt-2">
            Your personal games, friendships and existing loans
            will not be affected.
          </p>

          <p className="mt-2">
            You can request to join again later.
          </p>
        </div>

        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={leaving}
            onClick={handleClose}>
            Cancel
          </Button>

          <Button
            type="button"
            variant="danger"
            disabled={leaving}
            onClick={handleLeave}>
            {leaving ? "Leaving..." : "Leave Community"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
