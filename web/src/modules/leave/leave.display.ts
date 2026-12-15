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
 *
 * The human-readable label for the status this projection yields lives beside
 * it in `leaveStatusLabel`.
 */
export function displayLeaveStatus(
  status: LeaveStatus,
  reversed: boolean,
): LeaveStatus {
  return reversed ? LeaveStatus.CANCELLED : status;
}

/**
 * Human-readable labels for the statuses a leave row can display, keyed
 * exhaustively by the shared `LeaveStatus` enum: adding an enum member forces
 * a label here at compile time, so no raw enum value can ever reach a page.
 *
 * Pure presentation, produced at render time only — never persisted, never
 * sent over the wire, and never written back into a read model's status,
 * which stays the STORED status (GP-008). Its input is the DISPLAYED status —
 * the result of `displayLeaveStatus` — never the `(status, reversed)` pair.
 */
const LEAVE_STATUS_LABELS: Record<LeaveStatus, string> = {
  [LeaveStatus.DRAFT]: 'Draft',
  [LeaveStatus.SUBMITTED]: 'Submitted',
  [LeaveStatus.APPROVED]: 'Approved',
  [LeaveStatus.REJECTED]: 'Rejected',
  [LeaveStatus.CANCELLED]: 'Cancelled',
};

/**
 * The label for a single displayed leave status: the human-readable rendering
 * of what `displayLeaveStatus` projects, total over every `LeaveStatus` value.
 */
export function leaveStatusLabel(status: LeaveStatus): string {
  return LEAVE_STATUS_LABELS[status];
}
