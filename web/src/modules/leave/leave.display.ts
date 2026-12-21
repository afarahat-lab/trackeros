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
 * The ONE home for the human-readable label of every `LeaveStatus`.
 *
 * `Record<LeaveStatus, string>` is deliberately total: a member added to the
 * enum without a label here is a compile error, not a silent blank in the UI.
 * Like `displayLeaveStatus`, this is a pure projection — it holds no state,
 * persists nothing, and never reaches the wire: it relabels nothing in any API
 * response or stored value, it is consumed at render time only. It labels the
 * status it is GIVEN; composing it with `displayLeaveStatus` happens at the
 * call site, never inside it.
 */
export type LeaveStatusLabelMap = Record<LeaveStatus, string>;

const LEAVE_STATUS_LABELS: LeaveStatusLabelMap = {
  [LeaveStatus.DRAFT]: 'Draft',
  [LeaveStatus.SUBMITTED]: 'Submitted',
  [LeaveStatus.APPROVED]: 'Approved',
  [LeaveStatus.REJECTED]: 'Rejected',
  [LeaveStatus.CANCELLED]: 'Cancelled',
};

/**
 * The label of a displayed status: a direct lookup into `LeaveStatusLabelMap`.
 * Pure, total, and deterministic — it never throws, never returns undefined,
 * and has no fallback branch. To render a row that may be reversed, apply
 * `displayLeaveStatus` first and pass its result here.
 */
export function leaveStatusLabel(status: LeaveStatus): string {
  return LEAVE_STATUS_LABELS[status];
}
