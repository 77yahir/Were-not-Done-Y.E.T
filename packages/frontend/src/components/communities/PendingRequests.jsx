import { useRef, useState, useEffect } from "react";
import {
  getPendingJoinRequests,
  reviewJoinRequest
} from "../../services/communities";
import Button from "../ui/Button";
import Notice from "../ui/Notice";
import Panel from "../ui/Panel";
import { IconCheck, IconInbox, IconX } from "../ui/icons";
import EmptyState from "./EmptyState";
import { Link } from "react-router-dom";
import Avatar from "../ui/Avatar";

export function PendingRequests({ groupId, onMemberApproved }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [processingId, setProcessingId] = useState(null);
  const generationRef = useRef(0);
  const processingRef = useRef(false);

  async function handleReview(membershipId, decision) {
    if (processingRef.current) {
      return;
    }

    processingRef.current = true;

    const reviewGeneration = generationRef.current;

    setReviewError("");
    setProcessingId(membershipId);

    try {
      await reviewJoinRequest(membershipId, decision);

      if (reviewGeneration !== generationRef.current) {
        return;
      }

      setRequests((joinRequests) =>
        joinRequests.filter(
          (request) => request.membership_id !== membershipId
        )
      );

      if (decision === "approved") {
        onMemberApproved?.();
      }
    } catch (error) {
      if (reviewGeneration === generationRef.current) {
        setReviewError("Failed to review join request");
      }
      console.log(error);
    } finally {
      processingRef.current = false;
      if (reviewGeneration === generationRef.current) {
        setProcessingId(null);
      }
    }
  }

  useEffect(() => {
    let ignore = false;
    generationRef.current += 1;

    async function loadJoinRequests() {
      setRequests([]);
      setLoading(true);
      setError("");
      setReviewError("");
      setProcessingId(null);

      try {
        const data = await getPendingJoinRequests(groupId);
        if (!ignore) {
          setRequests(data.requests);
        }
      } catch (error) {
        if (!ignore) {
          setError("Failed to load pending join requests");
        }
        console.log(error);
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadJoinRequests();
    return () => {
      ignore = true;
      generationRef.current += 1;
    };
  }, [groupId]);

  // A fixed-width column beside the members on wide screens
  return (
    <Panel
      title="Pending Join Requests"
      icon={<IconInbox className="size-5" />}
      className="lg:w-96 lg:shrink-0"
      bodyClassName="flex flex-col gap-3">
      {loading && <Notice>Loading pending requests...</Notice>}

      {error && (
        <Notice tone="error" role="alert">
          {error}
        </Notice>
      )}
      {reviewError && (
        <Notice tone="error" role="alert">
          {reviewError}
        </Notice>
      )}

      {!loading && !error && requests.length === 0 && (
        <EmptyState icon={<IconInbox className="size-6" />}>
          No pending requests
        </EmptyState>
      )}

      {!loading && !error && requests.length > 0 && (
        <ul className="flex flex-col gap-2">
          {requests.map((request) => (
            <li
              key={request.membership_id}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-parchment-300 bg-parchment-50 p-3 shadow-sm shadow-black/10">
              <div className="flex min-w-0 flex-1 basis-56 items-center gap-3">
                <Avatar
                  name={request.username}
                  avatarId={request.avatar_id}
                  size="md"
                />

                <Link
                  to={`/users/${request.user_id}`}
                  state={{
                    from: `/communities/${groupId}`
                  }}
                  className="min-w-0 font-display text-lg leading-tight font-bold wrap-anywhere hover:underline">
                  {request.username ?? request.user_id}
                </Link>
              </div>

              <div className="ml-auto flex flex-wrap gap-2">
                <Button
                  size="sm"
                  disabled={processingId !== null || loading}
                  onClick={() =>
                    handleReview(
                      request.membership_id,
                      "approved"
                    )
                  }>
                  <IconCheck className="size-4" />
                  Accept
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={processingId !== null || loading}
                  onClick={() =>
                    handleReview(
                      request.membership_id,
                      "rejected"
                    )
                  }>
                  <IconX className="size-4" />
                  Decline
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
