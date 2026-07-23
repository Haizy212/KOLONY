"use client";

import { useActionState, useTransition, useState } from "react";
import { runMockKyc } from "@/actions/verification";
import { claimDistributionAction, fundDistributionAction } from "@/actions/distribution";
import {
  executeProposalAction,
  finalizeProposalAction,
  voteAction,
} from "@/actions/governance";
import { approveOfferingAction, rejectOfferingAction } from "@/actions/offering";
import { Button, ErrorNote, SuccessNote } from "@/components/ui";

type SimpleState = { error?: string; ok?: boolean; message?: string };

function Feedback({ state }: { state: SimpleState | null }) {
  if (!state) return null;
  return state.error ? (
    <ErrorNote>{state.error}</ErrorNote>
  ) : state.ok && state.message ? (
    <SuccessNote>{state.message}</SuccessNote>
  ) : null;
}

export function KycButton() {
  const [pending, startTransition] = useTransition();
  const [state, setState] = useState<SimpleState | null>(null);
  return (
    <div className="space-y-2">
      <Button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setState(await runMockKyc());
          })
        }
      >
        {pending ? "Verifying…" : "Run mock verification"}
      </Button>
      <Feedback state={state} />
    </div>
  );
}

export function ClaimButton({ allocationId }: { allocationId: string }) {
  const [state, action, pending] = useActionState(
    claimDistributionAction.bind(null, allocationId),
    null
  );
  return (
    <div className="space-y-2">
      <Button type="button" onClick={() => void action()} disabled={pending}>
        {pending ? "Claiming…" : "Claim to wallet"}
      </Button>
      <Feedback state={state} />
    </div>
  );
}

export function FundButton({ periodId }: { periodId: string }) {
  const [state, action, pending] = useActionState(fundDistributionAction.bind(null, periodId), null);
  return (
    <div className="space-y-2">
      <Button type="button" onClick={() => void action()} disabled={pending}>
        {pending ? "Funding…" : "Fund on-chain"}
      </Button>
      <Feedback state={state} />
    </div>
  );
}

export function VoteButtons({
  proposalId,
  alreadyVoted,
}: {
  proposalId: string;
  alreadyVoted: boolean;
}) {
  const [forState, forAction, forPending] = useActionState(
    voteAction.bind(null, proposalId, "FOR"),
    null
  );
  const [againstState, againstAction, againstPending] = useActionState(
    voteAction.bind(null, proposalId, "AGAINST"),
    null
  );
  if (alreadyVoted) {
    return <p className="text-xs font-medium text-emerald-700">✓ You voted</p>;
  }
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Button
          type="button"
          onClick={() => void forAction()}
          disabled={forPending || againstPending}
        >
          For
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => void againstAction()}
          disabled={forPending || againstPending}
        >
          Against
        </Button>
      </div>
      <Feedback state={forState ?? againstState} />
    </div>
  );
}

export function FinalizeButton({ proposalId }: { proposalId: string }) {
  const [state, action, pending] = useActionState(
    finalizeProposalAction.bind(null, proposalId),
    null
  );
  return (
    <div className="space-y-2">
      <Button type="button" variant="secondary" onClick={() => void action()} disabled={pending}>
        {pending ? "Finalizing…" : "Finalize result"}
      </Button>
      <Feedback state={state} />
    </div>
  );
}

export function ExecuteButton({ proposalId }: { proposalId: string }) {
  const [state, action, pending] = useActionState(
    executeProposalAction.bind(null, proposalId),
    null
  );
  return (
    <div className="space-y-2">
      <Button type="button" onClick={() => void action()} disabled={pending}>
        {pending ? "Executing…" : "Execute proposal"}
      </Button>
      <Feedback state={state} />
    </div>
  );
}

export function ApproveButtons({ propertyId }: { propertyId: string }) {
  const [approveState, approveAction, approvePending] = useActionState(
    approveOfferingAction.bind(null, propertyId),
    null
  );
  const [rejectState, rejectAction, rejectPending] = useActionState(
    rejectOfferingAction.bind(null, propertyId),
    null
  );
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Button type="button" onClick={() => void approveAction()} disabled={approvePending || rejectPending}>
          Approve & open
        </Button>
        <Button type="button" variant="secondary" onClick={() => void rejectAction()} disabled={approvePending || rejectPending}>
          Send back to draft
        </Button>
      </div>
      <Feedback state={approveState ?? rejectState} />
    </div>
  );
}
