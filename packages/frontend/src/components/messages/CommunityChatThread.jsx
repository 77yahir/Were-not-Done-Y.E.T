import { useCallback } from "react";
import { usePolledData } from "../../hooks/usePolledData";
import { useOptimisticMessages } from "../../hooks/useOptimisticMessages";
import {
  getCommunityMessages,
  sendCommunityMessage
} from "../../services/messages";
import MessageForm from "./MessageForm";
import MessageLog from "./MessageLog";
import ThreadHeader from "./ThreadHeader";

const POLL_MS = 5000;

function CommunityChatThread({ chat, onChange }) {
  const { group_id: groupId, name } = chat;

  const fetchMessages = useCallback(
    () => getCommunityMessages(groupId),
    [groupId]
  );

  const { data, error, reload } = usePolledData(
    fetchMessages,
    POLL_MS
  );

  const { displayData, handleSend } = useOptimisticMessages(
    data,
    (body) => sendCommunityMessage(groupId, body),
    reload,
    onChange
  );

  return (
    <section
      aria-label={`${name} group chat`}
      className="flex min-h-0 flex-1 flex-col gap-3">
      <ThreadHeader name={name} />

      <MessageLog
        data={displayData}
        error={error}
        emptyText="No messages yet. Say hello to the community!"
        showSenders
      />

      <MessageForm
        onSend={handleSend}
        forbiddenMessage="You're no longer a member of this community"
      />
    </section>
  );
}

export default CommunityChatThread;
