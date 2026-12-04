import { useState, useEffect, useRef } from "react";
import { getSession } from "../../services/auth";
import {
  getCommunityMembers,
  removeCommunityMember,
  appointCommunityAdmin,
  demoteCommunityAdmin
} from "../../services/communities";
import MessageLink from "../messages/MessageLink";
import Avatar from "../ui/Avatar";
import Button from "../ui/Button";
import Notice from "../ui/Notice";
import Panel from "../ui/Panel";
import { IconUsers } from "../ui/icons";
import EmptyState from "./EmptyState";
import RolePill from "./RolePill";
import { Link } from "react-router-dom";

export function MemberList({
  groupId,
  permissions,
  refreshVersion = 0,
  managementEnabled = true
}) {
  const [members, setMembers] = useState([]);
  const [loadedRequest, setLoadedRequest] = useState(null);
  const [removingId, setRemovingId] = useState(null);
  const [removalFailure, setRemovalFailure] = useState(null);
  const [myUserId, setMyUserId] = useState(null);
  const [roleAction, setRoleAction] = useState(null);
  const [changingRole, setChangingRole] = useState(false);
  const [roleError, setRoleError] = useState("");

  const processingRef = useRef(false);
  const generationRef = useRef(0);

  const hasLoaded =
    loadedRequest?.groupId === groupId &&
    loadedRequest?.refreshVersion === refreshVersion;
  const loading = Boolean(groupId) && !hasLoaded;
  const error = groupId
    ? hasLoaded
      ? loadedRequest.error
      : ""
    : "No community selected";
  const removeError =
    hasLoaded && removalFailure?.request === loadedRequest
      ? "Failed to remove community member"
      : "";

  useEffect(() => {
    getSession().then((session) => {
      setMyUserId(session?.user.id ?? null);
    });
  }, []);

  async function handleRemove(member) {
    if (processingRef.current) {
      return;
    }

    processingRef.current = true;
    const removeGeneration = generationRef.current;

    setRemovalFailure(null);
    setRemovingId(member.user_id);

    try {
      await removeCommunityMember(groupId, member.user_id);

      if (removeGeneration !== generationRef.current) {
        return;
      }

      setMembers((currentMembers) =>
        currentMembers.filter(
          (currentMember) =>
            currentMember.user_id !== member.user_id
        )
      );
      setRoleAction(null);
    } catch (error) {
      if (removeGeneration === generationRef.current) {
        setRemovalFailure({ request: loadedRequest });
      }
      setRoleError("Failed to remove community member");
      console.log(error);
    } finally {
      processingRef.current = false;

      setRemovingId(null);
    }
  }

  function canRemoveMember(member) {
    if (
      !managementEnabled ||
      !permissions?.can_review_requests
    ) {
      return false;
    }

    if (member.role === "owner") {
      return false;
    }

    if (permissions.role === "owner") {
      return (
        member.role === "member" || member.role === "admin"
      );
    }

    if (permissions.role === "admin") {
      return member.role === "member";
    }

    return false;
  }

  function canChangeRole(member) {
    return (
      managementEnabled &&
      permissions?.status === "approved" &&
      permissions?.role === "owner" &&
      member.user_id !== myUserId &&
      ["member", "admin"].includes(member.role)
    );
  }

  async function handleRoleChange() {
    if (!roleAction || processingRef.current) {
      return;
    }

    processingRef.current = true;
    const generation = generationRef.current;

    const { member, action } = roleAction;

    setChangingRole(true);
    setRoleError("");

    try {
      if (action === "promote") {
        await appointCommunityAdmin(groupId, member.user_id);
      } else {
        await demoteCommunityAdmin(groupId, member.user_id);
      }

      if (generation !== generationRef.current) {
        return;
      }

      setMembers((current) =>
        current.map((item) =>
          item.user_id === member.user_id
            ? {
                ...item,
                role: action === "promote" ? "admin" : "member"
              }
            : item
        )
      );

      setRoleAction(null);
    } catch (error) {
      console.error(error);

      if (generation === generationRef.current) {
        setRoleError("Failed to update member role");
      }
    } finally {
      processingRef.current = false;
      setChangingRole(false);
    }
  }

  useEffect(() => {
    if (!groupId) return;
    let ignore = false;
    generationRef.current += 1;

    async function loadMembers() {
      try {
        const data = await getCommunityMembers(groupId);

        if (!ignore) {
          setMembers(data.members ?? []);
          setLoadedRequest({
            groupId,
            refreshVersion,
            error: ""
          });
        }
      } catch (error) {
        if (!ignore) {
          setMembers([]);
          setLoadedRequest({
            groupId,
            refreshVersion,
            error: "Failed to load community members"
          });
        }
        console.log(error);
      }
    }

    loadMembers();

    return () => {
      ignore = true;
      generationRef.current += 1;
    };
  }, [groupId, refreshVersion]);

  // On wide screens this shares a row with the join requests, and
  // lg:flex-1 gives it all the room they leave
  return (
    <Panel
      title={
        loading
          ? "Community Members"
          : `Community Members (${members.length})`
      }
      icon={<IconUsers className="size-5" />}
      className="min-w-0 lg:flex-1"
      bodyClassName="flex flex-col gap-3">
      {loading && <Notice>Loading community members...</Notice>}

      {error && (
        <Notice tone="error" role="alert">
          {error}
        </Notice>
      )}

      {removeError && (
        <Notice tone="error" role="alert">
          {removeError}
        </Notice>
      )}

      {!loading && !error && members.length === 0 && (
        <EmptyState icon={<IconUsers className="size-6" />}>
          No community members found
        </EmptyState>
      )}

      {/* As many columns as fit. empty:hidden drops the list's gap
          when there are no members */}
      {!loading && !error && (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(22rem,100%),1fr))] gap-3 empty:hidden">
          {members.map((member) => (
            <li
              key={member.user_id}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-parchment-300 bg-parchment-50 p-3 shadow-sm shadow-black/10">
              <div className="flex min-w-0 flex-1 basis-40 items-center gap-3">
                <Avatar
                  name={member.username}
                  avatarId={member.avatar_id}
                />
                <div className="min-w-0">
                  <Link
                    to={`/users/${member.user_id}`}
                    state={{
                      from: `/communities/${groupId}`
                    }}
                    className="font-display text-lg leading-tight front-bold wrap-anywhere hover:underline">
                    {member.username}
                  </Link>
                  <p className="mt-1">
                    <RolePill role={member.role} />
                  </p>
                </div>
              </div>

              {/* Wraps onto its own line when the card is narrow */}
              <div className="ml-auto flex flex-wrap gap-2 empty:hidden">
                {myUserId && member.user_id !== myUserId && (
                  <MessageLink userId={member.user_id} />
                )}

                {canChangeRole(member) && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={
                      changingRole ||
                      removingId !== null ||
                      loading
                    }
                    onClick={() => {
                      setRoleError("");
                      setRoleAction({
                        member,
                        action:
                          member.role === "member"
                            ? "promote"
                            : "demote"
                      });
                    }}>
                    {member.role === "member"
                      ? "Promote to Admin"
                      : "Demote to Member"}
                  </Button>
                )}

                {canRemoveMember(member) && (
                  <Button
                    variant="danger"
                    size="sm"
                    disabled={
                      removingId !== null ||
                      changingRole ||
                      loading
                    }
                    onClick={() => {
                      setRoleError("");
                      setRoleAction({
                        member,
                        action: "remove"
                      });
                    }}>
                    {removingId === member.user_id
                      ? "Removing..."
                      : "Remove"}
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {roleAction && (
        <div
          role="group"
          aria-label="Confirm member action"
          className="flex flex-col gap-4 rounded-xl border border-parchment-400 bg-parchment-100 p-4">
          <h3 className="font-display text-xl font-bold">
            {roleAction.action === "remove"
              ? "Remove Member"
              : roleAction.action === "promote"
                ? "Promote to Admin"
                : "Demote to Member"}
          </h3>

          {roleError && (
            <Notice tone="error" role="alert">
              {roleError}
            </Notice>
          )}

          <p>
            Are you sure you want to {roleAction.action}{" "}
            <strong>{roleAction.member.username}</strong>?
          </p>

          <p className="text-sm text-ink-700">
            {roleAction.action === "remove"
              ? "This member will lose access to the community library and group chat. They can request to join again later."
              : roleAction.action === "promote"
                ? "This member will be able to review join requests and remove regular community members."
                : "This admin will lose management privileges but remain a member of the community."}
          </p>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={changingRole || removingId !== null}
              onClick={() => setRoleAction(null)}>
              Cancel
            </Button>

            <Button
              type="button"
              variant={
                roleAction.action === "remove"
                  ? "danger"
                  : "primary"
              }
              disabled={changingRole || removingId !== null}
              onClick={() => {
                if (roleAction.action === "remove") {
                  handleRemove(roleAction.member);
                } else {
                  handleRoleChange();
                }
              }}>
              {removingId !== null
                ? "Removing..."
                : changingRole
                  ? "Updating..."
                  : roleAction.action === "remove"
                    ? "Remove Member"
                    : roleAction.action === "promote"
                      ? "Promote"
                      : "Demote"}
            </Button>
          </div>
        </div>
      )}
    </Panel>
  );
}
