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
 * The canonical status-to-label mapping: the ONE place in the web app a
 * `LeaveStatus` is turned into prose. Total over all five `LeaveStatus` values
 * (`Record<LeaveStatus, string>` — the compiler rejects a missing key), pure,
 * and derived at render time: no identity, no persistence, no wire
 * representation.
 */
export const leaveStatusLabel: Record<LeaveStatus, string> = {
  [LeaveStatus.DRAFT]: 'Draft',
  [LeaveStatus.SUBMITTED]: 'Submitted',
  [LeaveStatus.APPROVED]: 'Approved',
  [LeaveStatus.REJECTED]: 'Rejected',
  [LeaveStatus.CANCELLED]: 'Cancelled',
};

/**
 * The label a surface renders for a leave request's status: the label of
 * `displayLeaveStatus(status, reversed)`.
 *
 * The composition order is load-bearing — the existing reversal projection is
 * applied FIRST and its result is what gets labelled, so a reversed request
 * renders 'Cancelled' while its stored status stays APPROVED. This function is
 * the ONE home of that order; no call site re-spells it. It is pure and total
 * over every `LeaveStatus` value and either boolean, with no error path, and it
 * writes nothing back: the stored status is never mutated (GP-008).
 */
export function displayLeaveStatusLabel(
  status: LeaveStatus,
  reversed: boolean,
): string {
  return leaveStatusLabel[displayLeaveStatus(status, reversed)];
}
