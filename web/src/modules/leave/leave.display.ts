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
 * Human-readable labels for a `LeaveStatus` value. The exhaustive
 * `Record<LeaveStatus, string>` makes the mapping total at compile time: an
 * enum value without a label is a type error, so `leaveStatusLabel` never
 * falls back and never returns undefined.
 *
 * This relabels the status it is given and nothing more — it applies no
 * reversal rule. Surfaces that carry a `reversed` flag project through
 * `displayLeaveStatus` first and label the result; surfaces that show the
 * STORED status (the detail page) label it directly.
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
