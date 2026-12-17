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
 * The ONE home for the human-readable label of every stored `LeaveStatus`.
 *
 * Beside `displayLeaveStatus` because the two compose: a surface first projects
 * the row's displayed status (`displayLeaveStatus`) and then spells it
 * (`labelLeaveStatus`). The `Record<LeaveStatus, string>` typing makes totality
 * compile-enforced — adding an enum value without a label is a type error, not
 * a silently missing label at render time.
 *
 * Like `displayLeaveStatus` it is a pure projection: it mutates nothing, does
 * no I/O, has no state and no localisation mechanism — one fixed label per
 * stored status.
 */
export const LEAVE_STATUS_LABELS: Record<LeaveStatus, string> = {
  [LeaveStatus.DRAFT]: 'Draft',
  [LeaveStatus.SUBMITTED]: 'Submitted',
  [LeaveStatus.APPROVED]: 'Approved',
  [LeaveStatus.REJECTED]: 'Rejected',
  [LeaveStatus.CANCELLED]: 'Cancelled',
};

/**
 * The human-readable label for a stored `LeaveStatus`: pure, total and
 * stateless — every value of the enum yields exactly one label, and no input
 * can make it throw.
 */
export function labelLeaveStatus(status: LeaveStatus): string {
  return LEAVE_STATUS_LABELS[status];
}
