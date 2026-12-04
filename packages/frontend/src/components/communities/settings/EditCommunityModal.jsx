import { useState } from "react";
import { updateCommunity } from "../../../services/communities";
import Modal from "../../ui/Modal";
import Button from "../../ui/Button";
import Notice from "../../ui/Notice";

export default function EditCommunityModal({
  community,
  onClose,
  onSaved
}) {
  const [name, setName] = useState(community.name);
  const [description, setDescription] = useState(
    community.description ?? ""
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function handleClose() {
    if (!saving) {
      onClose();
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const newName = name.trim();
    const newDescription = description.trim();

    setError("");

    if (newName.length < 1 || newName.length > 75) {
      setError(
        "Community name must be between 1 and 75 characters"
      );
      return;
    }

    if (newDescription.length > 1000) {
      setError("Description cannot exceed 1000 characters");
      return;
    }

    setSaving(true);

    try {
      await updateCommunity(
        community.group_id,
        newName,
        newDescription || null
      );

      onSaved({
        ...community,
        name: newName,
        description: newDescription || null
      });

      onClose();
    } catch (err) {
      console.error(err);

      setError(
        err.status === 403
          ? "Only the community owner can edit this community"
          : "Failed to update community"
      );
    } finally {
      setSaving(false);
    }
  }

  const unchanged =
    name.trim() === community.name &&
    description.trim() === (community.description ?? "");

  return (
    <Modal title="Edit Community" onClose={handleClose}>
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-4">
        {error && <Notice tone="error">{error}</Notice>}

        <div className="flex flex-col gap-1">
          <label htmlFor="community-name" className="font-bold">
            Community Name
          </label>

          <input
            id="community-name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={75}
            required
            disabled={saving}
            className="rounded-lg border border-parchment-400 bg-parchment-50 px-3 py-2 text-ink-900"
          />

          <p className="text-right text-xs text-ink-700">
            {name.length}/75
          </p>
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="community-description"
            className="font-bold">
            Description
          </label>

          <textarea
            id="community-description"
            value={description}
            onChange={(event) =>
              setDescription(event.target.value)
            }
            rows={5}
            maxLength={1000}
            disabled={saving}
            placeholder="Tell members about your community..."
            className="resize-y rounded-lg border border-parchment-400 bg-parchment-50 px-3 py-2 text-ink-900"
          />

          <p className="text-right text-xs text-ink-700">
            {description.length}/1000
          </p>
        </div>

        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={saving}
            onClick={handleClose}>
            Cancel
          </Button>

          <Button type="submit" disabled={saving || unchanged}>
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
