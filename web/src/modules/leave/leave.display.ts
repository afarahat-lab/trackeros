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
 * The human-readable label for a DISPLAYED status — the one home for status
 * display wording.
 *
 * Keyed on the raw `LeaveStatus` enum so totality is compiler-enforced: a
 * member added without a label is a type error, never a silent 'undefined'
 * render. There is no runtime fallback and no throw path; the type, not a
 * runtime guard, prevents the impossible key. The export IS the Record —
 * consume it by bracket indexing (`leaveStatusLabel[status]`), never by
 * calling it.
 *
 * Pure presentation data: never persisted, never sent to or received from the
 * API, never a filter value. Apply it to the DISPLAYED status, never the
 * stored one — `leaveStatusLabel[displayLeaveStatus(status, reversed)]` — so a
 * reversed request renders 'Cancelled' while its stored status stays APPROVED
 * (GP-008), `reversed` being read-only projection data that is never written
 * back.
 */
export const leaveStatusLabel: Record<LeaveStatus, string> = {
  [LeaveStatus.DRAFT]: 'Draft',
  [LeaveStatus.SUBMITTED]: 'Submitted',
  [LeaveStatus.APPROVED]: 'Approved',
  [LeaveStatus.REJECTED]: 'Rejected',
  [LeaveStatus.CANCELLED]: 'Cancelled',
};
