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
 * The canonical status-to-label catalog: one human-readable label per
 * `LeaveStatus` value.
 *
 * The ONE home for these literals. No other web file spells a status label; a
 * surface renders a status by composing `displayLeaveStatus` (which resolves a
 * reversal) with `leaveStatusLabel` (which names it). The `Record<LeaveStatus,
 * string>` annotation makes the map compile-time-exhaustive — exactly one entry
 * per enum value, no fallback and no default branch — so adding a status to the
 * shared enum fails to compile here until it is named.
 *
 * Private backing of `leaveStatusLabel`: the module's public label surface is
 * the function alone, exported through the module barrel.
 */
const LEAVE_STATUS_LABELS: Record<LeaveStatus, string> = {
  [LeaveStatus.DRAFT]: 'Draft',
  [LeaveStatus.SUBMITTED]: 'Submitted',
  [LeaveStatus.APPROVED]: 'Approved',
  [LeaveStatus.REJECTED]: 'Rejected',
  [LeaveStatus.CANCELLED]: 'Cancelled',
};

/**
 * The human-readable label for a leave status.
 *
 * Total over every `LeaveStatus` value: the exhaustive `Record` above is the
 * guarantee, so there is no fallback branch and the function never throws. Pure
 * presentation — it reads nothing, writes nothing, and never returns the raw
 * enum member.
 */
export function leaveStatusLabel(status: LeaveStatus): string {
  return LEAVE_STATUS_LABELS[status];
}
