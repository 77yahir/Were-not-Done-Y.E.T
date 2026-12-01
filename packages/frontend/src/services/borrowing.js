import { apiFetch } from "./api";

export const BORROWING_CHANGED = "borrowing-changed";

async function borrowingMutation(path, options) {
  const result = await apiFetch(path, options);

  window.dispatchEvent(
    new CustomEvent(BORROWING_CHANGED, {
      detail: { path }
    })
  );

  return result;
}

export function getBorrowedGames() {
  return apiFetch("/borrowings/");
}

export function getMyLending() {
  return apiFetch("/borrowings/lending");
}

export function requestBorrow(libraryItemId, dueAt) {
  return borrowingMutation("/borrowings/", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      library_item_id: libraryItemId,
      due_at: dueAt
    })
  });
}

export function respondToBorrowRequest(borrowingId, decision) {
  return borrowingMutation(
    `/borrowings/${borrowingId}/decision`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ decision })
    }
  );
}

export function markReturned(borrowingId) {
  return borrowingMutation(
    `/borrowings/${borrowingId}/return`,
    { method: "PATCH" }
  );
}

export function requestGameReturn(borrowingId) {
  return borrowingMutation(
    `/borrowings/${borrowingId}/request-return`,
    { method: "PATCH" }
  );
}

export function requestEarlyReturn(borrowingId) {
  return borrowingMutation(
    `/borrowings/${borrowingId}/early-return`,
    { method: "PATCH" }
  );
}
