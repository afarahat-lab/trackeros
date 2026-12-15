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
 * The human-readable label for a leave status: the catalog relabeling a raw
 * `LeaveStatus` enum value into the text a person reads on screen.
 *
 * The ONE home for this catalog, beside the reversal rule it composes with. It
 * is a total `Record<LeaveStatus, string>` rather than a lookup with a fallback
 * so that a status added to the enum cannot compile without a label. Like
 * `displayLeaveStatus` it is a pure projection: it relabels nothing in storage
 * and nothing on the wire — it is never persisted and never sent.
 */
const LEAVE_STATUS_LABELS: Record<LeaveStatus, string> = {
  [LeaveStatus.DRAFT]: 'Draft',
  [LeaveStatus.SUBMITTED]: 'Submitted',
  [LeaveStatus.APPROVED]: 'Approved',
  [LeaveStatus.REJECTED]: 'Rejected',
  [LeaveStatus.CANCELLED]: 'Cancelled',
};

/**
 * The public face of the label catalog: every valid `LeaveStatus` value returns
 * its label. Total and total-failure-free — guaranteed by the exhaustive
 * `Record` above — with no I/O and no failure path.
 */
export function leaveStatusLabel(status: LeaveStatus): string {
  return LEAVE_STATUS_LABELS[status];
}
