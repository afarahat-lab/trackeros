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
 * The human-readable label for every `LeaveStatus` value.
 *
 * The ONE home for leave-status wording, beside the projection above: a surface
 * renders `leaveStatusLabel(displayLeaveStatus(status, reversed))`, so the
 * projection decides WHICH status applies and this map decides WHAT it is
 * called. Typed `Record<LeaveStatus, string>` so it is exhaustive over the
 * enum — a future `LeaveStatus` member without a label is a compile-time
 * error, never a silent raw-enum fallback.
 *
 * Pure presentation-domain mapping: no state, no I/O, never persisted, never
 * crosses the API boundary.
 */
export const LEAVE_STATUS_LABELS: Record<LeaveStatus, string> = {
  [LeaveStatus.DRAFT]: 'Draft',
  [LeaveStatus.SUBMITTED]: 'Submitted',
  [LeaveStatus.APPROVED]: 'Approved',
  [LeaveStatus.REJECTED]: 'Rejected',
  [LeaveStatus.CANCELLED]: 'Cancelled',
};

/**
 * Label a leave status for display. Total over `LeaveStatus`: the backing map
 * is exhaustive, so there is no undefined fallback and no error path.
 */
export function leaveStatusLabel(status: LeaveStatus): string {
  return LEAVE_STATUS_LABELS[status];
}
