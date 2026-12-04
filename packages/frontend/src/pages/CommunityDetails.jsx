import { useEffect, useState } from "react";
import {
  useParams,
  useOutletContext,
  useNavigate
} from "react-router-dom";
import { MemberList } from "../components/communities/MemberList";
import CommunityChatLink from "../components/messages/CommunityChatLink";
import PageHeader from "../components/ui/PageHeader";
import {
  getMyCommunityPermissions,
  getCommunityDetails,
  requestToJoinCommunity
} from "../services/communities";
import GroupLibrary from "../components/communities/GroupLibrary";
import {
  IconLibrary,
  IconSettings,
  IconUsers,
  IconLogOut
} from "../components/ui/icons";
import CommunitySettings from "../components/communities/settings/CommunitySettings";
import LeaveCommunityModal from "../components/communities/LeaveCommunityModal";
import Button from "../components/ui/Button";

function CommunityDetails() {
  const { groupId } = useParams();
  const { currentUserId } = useOutletContext();

  return (
    <CommunityDetailsContent
      key={groupId}
      groupId={groupId}
      currentUserId={currentUserId}
    />
  );
}

function CommunityDetailsContent({ groupId, currentUserId }) {
  const [activeTab, setActiveTab] = useState("members");
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);

  const navigate = useNavigate();

  const [permissions, setPermissions] = useState(null);
  const [loading, setLoading] = useState(Boolean(groupId));
  const [error, setError] = useState(
    groupId ? "" : "No community selected"
  );
  const [community, setCommunity] = useState(null);
  const [communityLoading, setCommunityLoading] = useState(
    Boolean(groupId)
  );
  const [communityError, setCommunityError] = useState(
    groupId ? "" : "No community selected"
  );
  const [requesting, setRequesting] = useState(false);
  const [requestError, setRequestError] = useState("");

  useEffect(() => {
    if (!groupId) return;
    let ignore = false;

    async function loadPermissions() {
      try {
        const data = await getMyCommunityPermissions(groupId);

        if (!ignore) {
          setPermissions(data);
        }
      } catch {
        if (!ignore) {
          setError("Failed to load community permissions");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadPermissions();

    return () => {
      ignore = true;
    };
  }, [groupId]);

  useEffect(() => {
    if (!groupId) return;
    let ignore = false;

    async function loadCommunity() {
      try {
        const result = await getCommunityDetails(groupId);

        if (!ignore) {
          if (result.community) {
            setCommunity(result.community);
          } else {
            setCommunityError("Community not found");
          }
        }
      } catch (error) {
        if (!ignore) {
          console.error("Failed to load community:", error);
          setCommunityError(
            "Failed to load community information"
          );
        }
      } finally {
        if (!ignore) {
          setCommunityLoading(false);
        }
      }
    }

    loadCommunity();

    return () => {
      ignore = true;
    };
  }, [groupId]);

  async function handleJoinRequest() {
    if (requesting) return;

    setRequesting(true);
    setRequestError("");

    try {
      await requestToJoinCommunity(groupId);

      setPermissions((current) => ({
        ...current,
        status: "pending",
        can_review_requests: false
      }));
    } catch (error) {
      console.error(error);
      setRequestError("Failed to submit join request");
    } finally {
      setRequesting(false);
    }
  }

  // Approved members are in the community's group chat
  const showGroupChat =
    !loading && !error && permissions?.status === "approved";

  const isOwner =
    Boolean(currentUserId) &&
    community?.created_by_user_id === currentUserId;

  const canManageCommunity =
    !loading &&
    !error &&
    !communityLoading &&
    !communityError &&
    Boolean(community) &&
    permissions?.status === "approved" &&
    (isOwner || permissions.can_review_requests);

  const canLeaveCommunity =
    !loading &&
    !error &&
    !communityLoading &&
    !communityError &&
    Boolean(community) &&
    Boolean(currentUserId) &&
    !isOwner &&
    permissions?.status === "approved" &&
    ["member", "admin"].includes(permissions.role);

  return (
    <div>
      <PageHeader
        title={
          communityLoading
            ? "Loading community..."
            : (community?.name ?? "Community Details")
        }
        subtitle={
          community?.description ??
          "Meet the people in this community."
        }
        icon={<IconUsers className="size-8" />}
        action={
          showGroupChat && (
            <div className="flex flex-wrap items-center gap-2">
              <CommunityChatLink groupId={groupId} />

              {canLeaveCommunity && (
                <Button
                  type="button"
                  variant="danger"
                  onClick={() => setLeaveModalOpen(true)}>
                  <IconLogOut className="size-5" />
                  Leave Community
                </Button>
              )}
            </div>
          )
        }
      />

      {!loading && !error && permissions && (
        <div className="mb-4">
          {permissions.status === "pending" && (
            <p>Request Pending</p>
          )}

          {(permissions.status === null ||
            permissions.status === "rejected" ||
            permissions.status === "removed") && (
            <button
              type="button"
              disabled={requesting}
              onClick={handleJoinRequest}>
              {requesting ? "Submitting..." : "Request to Join"}
            </button>
          )}

          {requestError && <p role="alert">{requestError}</p>}
        </div>
      )}

      {!loading &&
        !error &&
        permissions?.status === "approved" && (
          <div className="flex flex-col gap-5">
            {/* Community navigation */}
            <div className="flex flex-wrap gap-2 rounded-xl border border-parchment-300 bg-parchment-100 p-2">
              <button
                type="button"
                aria-pressed={activeTab === "members"}
                onClick={() => setActiveTab("members")}
                className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg px-5 py-3 font-bold transition-colors ${
                  activeTab === "members"
                    ? "bg-wood-700 text-parchment-50"
                    : "text-wood-700 hover:bg-parchment-200"
                }`}>
                <IconUsers className="size-5" />
                Members
              </button>

              <button
                type="button"
                aria-pressed={activeTab === "library"}
                onClick={() => setActiveTab("library")}
                className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg px-5 py-3 font-bold transition-colors ${
                  activeTab === "library"
                    ? "bg-wood-700 text-parchment-50"
                    : "text-wood-700 hover:bg-parchment-200"
                }`}>
                <IconLibrary className="size-5" />
                Group Library
              </button>

              {canManageCommunity && (
                <button
                  type="button"
                  aria-pressed={activeTab === "settings"}
                  onClick={() => setActiveTab("settings")}
                  className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg px-5 py-3 font-bold transition-colors ${
                    activeTab === "settings"
                      ? "bg-wood-700 text-parchment-50"
                      : "text-wood-700 hover:bg-parchment-200"
                  }`}>
                  <IconSettings className="size-5" />
                  Settings
                </button>
              )}

              {/* Community settings */}
              {activeTab === "settings" &&
                canManageCommunity && (
                  <CommunitySettings
                    community={community}
                    permissions={permissions}
                    currentUserId={currentUserId}
                    onUpdated={setCommunity}
                  />
                )}
            </div>

            {/* Community members */}
            {activeTab === "members" && (
              <MemberList
                groupId={groupId}
                permissions={permissions}
                managementEnabled={false}
              />
            )}

            {/* Combined community game collection */}
            {activeTab === "library" && (
              <GroupLibrary
                groupId={groupId}
                currentUserId={currentUserId}
              />
            )}
          </div>
        )}

      {communityError && (
        <p role="alert" className="text-sm text-berry-700">
          {communityError}
        </p>
      )}

      {loading && (
        <p className="text-parchment-200">
          Loading community permissions...
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-berry-600/40 bg-berry-100 px-4 py-3 text-sm font-bold text-berry-700">
          {error}
        </p>
      )}
      {canLeaveCommunity && leaveModalOpen && (
        <LeaveCommunityModal
          community={community}
          onClose={() => setLeaveModalOpen(false)}
          onLeft={() =>
            navigate("/communities", { replace: true })
          }
        />
      )}
    </div>
  );
}

export default CommunityDetails;
