import { useState } from "react";
import { deleteCommunity } from "../../../services/communities";
import Modal from "../../ui/Modal";
import Button from "../../ui/Button";
import Notice from "../../ui/Notice";

export default function DeleteCommunityModal({
  community,
  onClose,
  onDeleted
}) {
  const [confirmation, setConfirmation] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const confirmed = confirmation === community.name;

  function handleClose() {
    if (!deleting) {
      onClose();
    }
  }

  async function handleDelete(event) {
    event.preventDefault();

    if (!confirmed || deleting) {
      return;
    }

    setDeleting(true);
    setError("");

    try {
      await deleteCommunity(community.group_id);
      onDeleted();
    } catch (err) {
      console.error(err);

      setError(
        err.status === 403
          ? "Only the community owner can delete this community"
          : "Failed to delete community"
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Modal title="Delete Community" onClose={handleClose}>
      <form
        onSubmit={handleDelete}
        className="flex flex-col gap-4">
        {error && <Notice tone="error">{error}</Notice>}

        <div className="rounded-xl border border-berry-600/40 bg-berry-100 p-4 text-berry-700">
          <p className="font-bold">
            This action cannot be undone.
          </p>

          <p className="mt-2 text-sm">
            Deleting this community permanently removes its
            memberships, pending join requests and group chat
            history.
          </p>
        </div>

        <p className="text-sm text-ink-700">
          Members will keep their personal game collections,
          friendships and existing borrowing records.
        </p>

        <div className="flex flex-col gap-2">
          <label
            htmlFor="confirm-community-name"
            className="text-sm">
            Type <strong>{community.name}</strong> to confirm.
          </label>

          <input
            id="confirm-community-name"
            type="text"
            value={confirmation}
            onChange={(event) =>
              setConfirmation(event.target.value)
            }
            autoComplete="off"
            disabled={deleting}
            className="rounded-lg border border-parchment-400 bg-parchment-50 px-3 py-2 text-ink-900"
          />
        </div>

        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={deleting}
            onClick={handleClose}>
            Cancel
          </Button>

          <button
            type="submit"
            disabled={!confirmed || deleting}
            className="cursor-pointer rounded-lg bg-berry-700 px-4 py-2 font-bold text-white transition-colors hover:bg-berry-600 disabled:cursor-not-allowed disabled:opacity-50">
            {deleting ? "Deleting..." : "Delete Community"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
