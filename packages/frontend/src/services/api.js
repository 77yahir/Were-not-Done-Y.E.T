import { supabase } from "../lib/supabaseClient";

const API_URL = (import.meta.env.VITE_API_URL ?? "").replace(
  /\/$/,
  ""
);

// Share identical GET requests that are already in progress.
const pendingRequests = new Map();

export function apiUrl(path) {
  return `${API_URL}/api${path}`;
}

async function executeRequest(path, options, headers) {
  const response = await fetch(apiUrl(path), {
    ...options,
    headers
  });

  if (!response.ok) {
    const error = new Error(
      `API request failed: ${response.status}`
    );

    error.status = response.status;
    throw error;
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export async function apiFetch(path, options = {}) {
  const {
    data: { session },
    error: sessionError
  } = await supabase.auth.getSession();

  if (sessionError) {
    throw sessionError;
  }

  if (!session) {
    throw new Error("User is not signed in");
  }

  const headers = new Headers(options.headers);

  headers.set(
    "Authorization",
    `Bearer ${session.access_token}`
  );

  const method = (options.method ?? "GET").toUpperCase();

  // Never deduplicate mutations or requests with custom options.
  if (
    method !== "GET" ||
    Object.keys(options).some((key) => key !== "method")
  ) {
    return executeRequest(path, options, headers);
  }

  // Keep requests isolated by authenticated session.
  const requestKey = `${session.access_token}:${path}`;

  if (pendingRequests.has(requestKey)) {
    return pendingRequests.get(requestKey);
  }

  const request = executeRequest(
    path,
    options,
    headers
  ).finally(() => {
    if (pendingRequests.get(requestKey) === request) {
      pendingRequests.delete(requestKey);
    }
  });

  pendingRequests.set(requestKey, request);

  return request;
}
