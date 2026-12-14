import { LeaveStatus } from '../../shared/types/index';

/**
 * The human-readable label for each `LeaveStatus` value, keyed by the enum
 * itself. The ONE home for this mapping: it is total and exhaustive over the
 * enum with no fallback label, so adding a `LeaveStatus` member without a label
 * is a compile error rather than a missing word in the UI.
 *
 * Pure presentation value: it is never persisted, never carried on any API
 * response, never written back into a `LeaveRequestView` or
 * `LeaveRequestListItem`, and never fed to the `?status=` filter (which matches
 * the STORED enum values, GP-008).
 */
export const LEAVE_STATUS_LABELS: Record<LeaveStatus, string> = {
  [LeaveStatus.DRAFT]: 'Draft',
  [LeaveStatus.SUBMITTED]: 'Submitted',
  [LeaveStatus.APPROVED]: 'Approved',
  [LeaveStatus.REJECTED]: 'Rejected',
  [LeaveStatus.CANCELLED]: 'Cancelled',
};

/**
 * The label to render for a `LeaveStatus` value, read only from
 * `LEAVE_STATUS_LABELS`. Pure, synchronous and total over the enum: the
 * `Record<LeaveStatus, string>` type guarantees a string for every member, so
 * it cannot fail and has no fallback.
 *
 * Compose it AFTER `displayLeaveStatus` —
 * `formatLeaveStatusLabel(displayLeaveStatus(status, reversed))` — since the
 * label of a string cannot re-enter the projection. Pages do this inline; the
 * label is derived per render and never stored or sent anywhere.
 */
export function formatLeaveStatusLabel(status: LeaveStatus): string {
  return LEAVE_STATUS_LABELS[status];
}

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
