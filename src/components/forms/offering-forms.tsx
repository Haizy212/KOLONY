"use client";

import { useActionState } from "react";
import { createOfferingAction, type OfferingState } from "@/actions/offering";
import { createProposalAction, type GovernanceState } from "@/actions/governance";
import { Button, ErrorNote, Field, Input, SuccessNote, TextArea } from "@/components/ui";

export function CreateOfferingForm() {
  const [state, action, pending] = useActionState<OfferingState, FormData>(
    createOfferingAction,
    {}
  );
  return (
    <form action={action} className="space-y-4">
      {state.error ? <ErrorNote>{state.error}</ErrorNote> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Property name">
          <Input name="name" placeholder="e.g. Sunset Ridge Apartments" required />
        </Field>
        <Field label="Location">
          <Input name="location" placeholder="e.g. Denver, CO" required />
        </Field>
        <Field label="Property type">
          <Input name="propertyType" placeholder="e.g. Multifamily" required />
        </Field>
        <Field label="Token supply (units)">
          <Input type="number" name="tokenSupply" min={1} placeholder="5000" required />
        </Field>
        <Field label="Target raise (USD)">
          <Input name="targetRaise" placeholder="500000" required />
        </Field>
        <Field label="Unit price (USD)">
          <Input name="unitPrice" placeholder="100" required />
        </Field>
        <Field label="Minimum investment (USD)">
          <Input name="minInvestment" placeholder="1000" required />
        </Field>
        <Field label="Projected yield (%)">
          <Input name="projectedYield" placeholder="7.2" />
        </Field>
        <Field label="Occupancy (%)">
          <Input name="occupancy" placeholder="94" />
        </Field>
        <Field label="Hold period (years)">
          <Input name="holdPeriod" placeholder="7" />
        </Field>
      </div>
      <Field label="Description">
        <TextArea name="description" rows={4} placeholder="Property overview and investment thesis…" required />
      </Field>
      <Button type="submit" disabled={pending}>
        {pending ? "Creating…" : "Create offering & submit for review"}
      </Button>
      <p className="text-xs text-zinc-500">
        The offering is created as <span className="font-medium">under review</span> and must be
        approved by an administrator before investors can subscribe.
      </p>
    </form>
  );
}

export function CreateProposalForm({ propertyId }: { propertyId: string }) {
  const [state, action, pending] = useActionState<GovernanceState, FormData>(
    createProposalAction.bind(null, propertyId),
    {}
  );
  return (
    <form action={action} className="space-y-4">
      {state.error ? <ErrorNote>{state.error}</ErrorNote> : null}
      {state.ok && state.message ? <SuccessNote>{state.message}</SuccessNote> : null}
      <Field label="Title">
        <Input name="title" placeholder="e.g. Approve roof replacement budget" required />
      </Field>
      <Field label="Description" hint="Voting is open for 5 minutes in this demo build.">
        <TextArea
          name="description"
          rows={3}
          placeholder="Explain the proposal, its financial impact, and what execution means…"
          required
        />
      </Field>
      <Button type="submit" disabled={pending}>
        {pending ? "Submitting…" : "Submit proposal"}
      </Button>
    </form>
  );
}
