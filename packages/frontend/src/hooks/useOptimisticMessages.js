import { useState } from "react";

export function useOptimisticMessages(
  data,
  send,
  reload,
  onChange
) {
  const [pendingMessages, setPendingMessages] = useState([]);

  const serverMessages = data?.messages ?? [];

  const visiblePending = pendingMessages.filter(
    (pending) =>
      !serverMessages.some(
        (message) => message.message_id === pending.message_id
      )
  );

  const displayData =
    data || visiblePending.length
      ? {
          ...data,
          messages: [...serverMessages, ...visiblePending]
        }
      : data;

  async function handleSend(body) {
    const temporaryId = crypto.randomUUID();

    const optimisticMessage = {
      message_id: temporaryId,
      body,
      created_at: new Date().toISOString(),
      is_mine: true,
      pending: true
    };

    setPendingMessages((current) => [
      ...current.filter(
        (pending) =>
          !serverMessages.some(
            (message) =>
              message.message_id === pending.message_id
          )
      ),
      optimisticMessage
    ]);

    try {
      const result = await send(body);

      setPendingMessages((current) =>
        current.map((message) =>
          message.message_id === temporaryId
            ? {
                ...message,
                message_id: result.message_id,
                pending: false
              }
            : message
        )
      );
    } catch (error) {
      setPendingMessages((current) =>
        current.filter(
          (message) => message.message_id !== temporaryId
        )
      );

      throw error;
    }

    // The message was saved. Refresh in the background without
    // making the message form wait for more network requests.
    void Promise.allSettled([
      Promise.resolve().then(reload),
      Promise.resolve().then(onChange)
    ]);
  }

  return { displayData, handleSend };
}
