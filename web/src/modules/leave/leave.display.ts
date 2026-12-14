import { LeaveStatus } from '../../shared/types/index';

/**
 * The displayed status of a leave request row: `CANCELLED` when the request has
 * been reversed by a reversal row, otherwise the row's own stored status.
 *
 * The ONE home for this rule. It is exported rather than inlined because more
 * than one surface renders a status — the employee's leave list and the manager's
 * approvals queue — and a rule expressed twice is a rule that will eventually be
 * expressed inconsistently. It is a pure projection of `(status, reversed)` onto
 * the raw `LeaveStatus` enum: it relabels nothing, mutates nothing, and is total
 * over every `LeaveStatus` value and either boolean.
 *
 * `reversed` is read-only projection data, never written back: the row's own
 * `status` stays the STORED status (GP-008), which is what `?status=` filters on.
 */
export function displayLeaveStatus(
  status: LeaveStatus,
  reversed: boolean,
): LeaveStatus {
  return reversed ? LeaveStatus.CANCELLED : status;
}

/**
 * The ONE human-readable label for each displayed status, keyed by the raw
 * `LeaveStatus` enum. A `Record` over the enum makes totality a compile-time
 * property: adding a sixth status fails to compile here instead of rendering a
 * raw enum value on screen.
 *
 * Presentation wording only — never persisted, never on the wire, and it feeds
 * no logic. `leaveStatusLabel` takes the DISPLAYED status (the result of
 * `displayLeaveStatus`), never a `(status, reversed)` pair, so the reversal
 * rule keeps exactly one home.
 */
export const LeaveStatusLabel: Record<LeaveStatus, string> = {
  [LeaveStatus.DRAFT]: 'Draft',
  [LeaveStatus.SUBMITTED]: 'Submitted',
  [LeaveStatus.APPROVED]: 'Approved',
  [LeaveStatus.REJECTED]: 'Rejected',
  [LeaveStatus.CANCELLED]: 'Cancelled',
};

/**
 * Pure, total accessor over `LeaveStatusLabel`: deterministic, no error path,
 * no runtime fallback — the mapping's exhaustiveness is the guarantee.
 */
export function leaveStatusLabel(status: LeaveStatus): string {
  return LeaveStatusLabel[status];
}
