import { apiFetch } from "./api";

export async function createCommunity(name, description) {
  return apiFetch("/communities/", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      name: name,
      description: description
    })
  });
}

export async function reviewJoinRequest(
  membershipId,
  decision
) {
  return apiFetch(
    `/communities/requests/${membershipId}/review`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        decision: decision
      })
    }
  );
}

export async function getPendingJoinRequests(groupId) {
  return apiFetch(`/communities/${groupId}/requests`, {
    method: "GET"
  });
}

export async function getMyCommunityPermissions(groupId) {
  return apiFetch(`/communities/${groupId}/membership/me`, {
    method: "GET"
  });
}

export async function removeCommunityMember(groupId, userId) {
  return apiFetch(`/communities/${groupId}/members/${userId}`, {
    method: "DELETE"
  });
}

export async function getCommunityMembers(groupId) {
  return apiFetch(`/communities/${groupId}/members`, {
    method: "GET"
  });
}

export async function getMyCommunities() {
  return apiFetch("/communities/mine", {
    method: "GET"
  });
}

export async function getDiscoverableCommunities() {
  return apiFetch("/communities/discover", {
    method: "GET"
  });
}

export async function requestToJoinCommunity(groupId) {
  return apiFetch(`/communities/${groupId}/requests`, {
    method: "POST",
    headers: {}
  });
}

export async function getCommunityDetails(groupId) {
  return apiFetch(`/communities/${groupId}`, {
    method: "GET"
  });
}

export function getCommunityLibrary(groupId) {
  return apiFetch(`/communities/${groupId}/library`);
}

export function updateCommunity(groupId, name, description) {
  return apiFetch(`/communities/${groupId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      name,
      description
    })
  });
}

export function deleteCommunity(groupId) {
  return apiFetch(`/communities/${groupId}`, {
    method: "DELETE"
  });
}

export function leaveCommunity(groupId) {
  return apiFetch(`/communities/${groupId}/membership/me`, {
    method: "DELETE"
  });
}

export function appointCommunityAdmin(groupId, userId) {
  return apiFetch(
    `/communities/${groupId}/members/${userId}/promote`,
    { method: "PATCH" }
  );
}

export function demoteCommunityAdmin(groupId, userId) {
  return apiFetch(
    `/communities/${groupId}/members/${userId}/demote`,
    { method: "PATCH" }
  );
}
