import { useState } from "react";
import { useNavigate } from "react-router-dom";

import SettingsRow from "../../settings/SettingsRow";
import Panel from "../../ui/Panel";
import Modal from "../../ui/Modal";
import {
  IconSettings,
  IconEdit,
  IconUsers,
  IconInbox,
  IconTrash
} from "../../ui/icons";

import { MemberList } from "../MemberList";
import { PendingRequests } from "../PendingRequests";

import EditCommunityModal from "./EditCommunityModal";
import DeleteCommunityModal from "./DeleteCommunityModal";

export default function CommunitySettings({
  community,
  permissions,
  currentUserId,
  onUpdated
}) {
  const [activeModal, setActiveModal] = useState(null);
  const [membersRefreshVersion, setMembersRefreshVersion] =
    useState(0);

  const navigate = useNavigate();

  const isOwner =
    Boolean(currentUserId) &&
    community.created_by_user_id === currentUserId;

  const canManage =
    permissions?.status === "approved" &&
    (isOwner || permissions.can_review_requests);

  function handleClose() {
    setActiveModal(null);
  }

  if (!canManage) {
    return null;
  }

  return (
    <div className="flex flex-col gap-5">
      {isOwner && (
        <Panel
          title="General"
          icon={<IconSettings className="size-5" />}>
          <SettingsRow
            title="Edit Community"
            description="Change your community name and description"
            icon={<IconEdit className="size-5" />}
            onClick={() => setActiveModal("edit")}
          />
        </Panel>
      )}

      <Panel
        title="Member Management"
        icon={<IconUsers className="size-5" />}>
        <div className="flex flex-col gap-3">
          <SettingsRow
            title="Manage Members"
            description="View, message and remove community members"
            icon={<IconUsers className="size-5" />}
            onClick={() => setActiveModal("members")}
          />

          <SettingsRow
            title="Join Requests"
            description="Review pending membership requests"
            icon={<IconInbox className="size-5" />}
            onClick={() => setActiveModal("requests")}
          />
        </div>
      </Panel>

      {isOwner && (
        <Panel
          title="Danger Zone"
          icon={<IconTrash className="size-5" />}>
          <button
            type="button"
            onClick={() => setActiveModal("delete")}
            className="flex w-full cursor-pointer items-center gap-4 rounded-xl border border-berry-600/40 bg-berry-100 px-4 py-4 text-left text-berry-700 transition-colors hover:border-berry-700">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-lg">
              <IconTrash className="size-6" />
            </span>

            <span className="min-w-0 flex-1">
              <span className="block font-display text-lg font-bold">
                Delete Community
              </span>

              <span className="block text-sm">
                Permanently delete this community
              </span>
            </span>

            <span aria-hidden="true">›</span>
          </button>
        </Panel>
      )}

      {isOwner && activeModal === "edit" && (
        <EditCommunityModal
          community={community}
          onClose={handleClose}
          onSaved={onUpdated}
        />
      )}

      {activeModal === "members" && (
        <Modal
          title="Manage Members"
          onClose={handleClose}
          size="xl">
          <MemberList
            groupId={community.group_id}
            permissions={permissions}
            refreshVersion={membersRefreshVersion}
          />
        </Modal>
      )}

      {activeModal === "requests" && (
        <Modal
          title="Join Requests"
          onClose={handleClose}
          size="lg">
          <PendingRequests
            groupId={community.group_id}
            onMemberApproved={() =>
              setMembersRefreshVersion((version) => version + 1)
            }
          />
        </Modal>
      )}

      {isOwner && activeModal === "delete" && (
        <DeleteCommunityModal
          community={community}
          onClose={handleClose}
          onDeleted={() =>
            navigate("/communities", { replace: true })
          }
        />
      )}
    </div>
  );
}
