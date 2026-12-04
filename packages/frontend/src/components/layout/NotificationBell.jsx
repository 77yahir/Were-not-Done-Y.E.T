import { useEffect, useState } from "react";
import {
  getNotifications,
  markAsRead,
  deleteNotification
} from "../../services/notifications";
import {
  BORROWING_CHANGED,
  respondToBorrowRequest
} from "../../services/borrowing";
import { IconBell } from "../ui/icons";
import { supabase } from "../../lib/supabaseClient";

function NotificationBell() {
  const [notifications, setNotifications] = useState([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    let generation = 0;

    async function load() {
      const currentGeneration = ++generation;

      try {
        const data = await getNotifications();

        if (active && currentGeneration === generation) {
          setNotifications(Array.isArray(data) ? data : []);
          setError(null);
        }
      } catch (err) {
        console.error(err);

        if (active && currentGeneration === generation) {
          setError("Could not load notifications");
        }
      }
    }

    load();

    const channel = supabase
      .channel(`notifications-${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications"
        },
        () => {
          load();
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          load();
        }
      });

    window.addEventListener(BORROWING_CHANGED, load);

    window.addEventListener("focus", load);

    const interval = window.setInterval(() => {
      if (!document.hidden) {
        load();
      }
    }, 15000);

    return () => {
      active = false;

      void supabase.removeChannel(channel);

      window.clearInterval(interval);

      window.removeEventListener(BORROWING_CHANGED, load);

      window.removeEventListener("focus", load);
    };
  }, []);

  async function handleDecision(notification, decision) {
    setError(null);

    try {
      await respondToBorrowRequest(
        notification.related_borrowing_id,
        decision
      );
    } catch (err) {
      console.error(err);

      setError(
        err.status === 409
          ? "Game already borrowed"
          : "Couldn't update request"
      );
    }
  }

  const unreadCount = notifications.filter(
    (n) => !n.is_read
  ).length;

  async function handleClick(notification) {
    if (notification.is_read) return;

    try {
      await markAsRead(notification.notification_id);
      setNotifications((prev) =>
        prev.map((n) =>
          n.notification_id === notification.notification_id
            ? { ...n, is_read: true }
            : n
        )
      );
    } catch (err) {
      console.error(err);
    }
  }

  async function handleDelete(notification) {
    setError(null);

    try {
      await deleteNotification(notification.notification_id);
      setNotifications((prev) =>
        prev.filter(
          (n) =>
            n.notification_id !== notification.notification_id
        )
      );
    } catch (err) {
      console.error(err);
      setError("Could not remove notification");
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        className="relative flex size-10 cursor-pointer items-center justify-center rounded-full text-parchment-200 transition-colors hover:bg-wood-700/70 hover:text-parchment-50"
        onClick={() => setMenuOpen((open) => !open)}
        aria-expanded={menuOpen}
        aria-label={`Notifications, ${unreadCount} unread`}>
        <IconBell className="size-6" />
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-berry-600 px-1 text-[11px] font-extrabold text-parchment-50 ring-2 ring-wood-950">
            {unreadCount}
          </span>
        )}
      </button>

      {menuOpen && (
        <div className="bg-parchment bb-scrollbar absolute right-0 z-50 mt-2 max-h-80 w-80 max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-xl border border-parchment-300 p-1.5 text-ink-900 shadow-panel [--focus-color:var(--color-ink-900)]">
          <p className="px-2.5 pt-1 pb-2 font-display text-lg font-bold">
            Notifications
          </p>

          {error && (
            <p className="px-2.5 pb-2 text-sm text-berry-700">
              {error}
            </p>
          )}
          {!error && notifications.length === 0 && (
            <p className="px-2.5 pb-2 text-sm text-ink-700">
              No notifications
            </p>
          )}

          <ul className="flex flex-col gap-1">
            {notifications.map((n) => (
              <li key={n.notification_id} className="relative">
                <button
                  type="button"
                  className={`flex w-full cursor-pointer items-start gap-2 rounded-lg py-2 pr-9 pl-2.5 text-left text-sm transition-colors hover:bg-parchment-200 ${
                    n.is_read
                      ? "text-ink-500"
                      : "bg-parchment-50 text-ink-900"
                  }`}
                  onClick={() => handleClick(n)}>
                  {/* A red dot marks the ones not read yet */}
                  <span
                    aria-hidden="true"
                    className={`mt-1.5 size-2 shrink-0 rounded-full ${
                      n.is_read ? "" : "bg-berry-600"
                    }`}
                  />
                  <span>
                    {!n.is_read && (
                      <span className="sr-only">Unread: </span>
                    )}
                    {n.sender?.username && (
                      <strong>{n.sender.username} </strong>
                    )}
                    {n.message}
                  </span>
                </button>
                {n.type !== "borrow_request" && (
                  <button
                    type="button"
                    onClick={() => handleDelete(n)}
                    aria-label="Remove notification"
                    className="absolute top-1.5 right-1.5 flex size-6 cursor-pointer items-center justify-center rounded-full text-ink-500 transition-colors hover:bg-parchment-300 hover:text-ink-900">
                    ×
                  </button>
                )}
                {n.type === "borrow_request" &&
                  n.related_borrowing_id && (
                    <div className="flex gap-2 px-2.5 pb-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleDecision(n, "approved")
                        }
                        className="rounded-lg bg-wood-700 px-3 py-1.5 text-sm font-semibold text-parchment-50">
                        Approve
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleDecision(n, "declined")
                        }
                        className="rounded-lg border border-parchment-400 px-3 py-1.5 text-sm font-semibold text-ink-900">
                        Deny
                      </button>
                    </div>
                  )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default NotificationBell;
