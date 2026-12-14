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
 * The ONE home for the human-readable label of a leave status: DRAFT → 'Draft',
 * SUBMITTED → 'Submitted', APPROVED → 'Approved', REJECTED → 'Rejected',
 * CANCELLED → 'Cancelled'.
 *
 * A stateless, presentation-only projection: it is total over every `LeaveStatus`
 * value, mutates nothing, and never appears in an API payload. The map is typed
 * `Record<LeaveStatus, string>` so a missing enum value is a compile error —
 * there is deliberately no runtime fallback. Compose with `displayLeaveStatus`
 * when a row may be reversed:
 * `leaveStatusLabel(displayLeaveStatus(status, reversed))`.
 */
const LEAVE_STATUS_LABELS: Record<LeaveStatus, string> = {
  [LeaveStatus.DRAFT]: 'Draft',
  [LeaveStatus.SUBMITTED]: 'Submitted',
  [LeaveStatus.APPROVED]: 'Approved',
  [LeaveStatus.REJECTED]: 'Rejected',
  [LeaveStatus.CANCELLED]: 'Cancelled',
};

export function leaveStatusLabel(status: LeaveStatus): string {
  return LEAVE_STATUS_LABELS[status];
}
