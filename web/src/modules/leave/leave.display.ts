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
 * The ONE human-readable label for every status, total over the closed
 * `LeaveStatus` enum: exhaustiveness is a compile-time property of the Record,
 * so a member added to the enum without a label here fails the build rather
 * than rendering a raw value or a silent fallback. A pure static catalog:
 * fixed string literals, no I/O, no Intl, no state.
 *
 * Module-local by design — the Record is never exported. `leaveStatusLabel`
 * below is the single exported surface over it, so no call site ever spells a
 * label itself.
 */
const LeaveStatusLabelMap: Record<LeaveStatus, string> = {
  [LeaveStatus.DRAFT]: 'Draft',
  [LeaveStatus.SUBMITTED]: 'Submitted',
  [LeaveStatus.APPROVED]: 'Approved',
  [LeaveStatus.REJECTED]: 'Rejected',
  [LeaveStatus.CANCELLED]: 'Cancelled',
};

/**
 * The label for a status. Total and deterministic: every `LeaveStatus` member
 * yields its fixed label — no error path, no undefined return, no runtime
 * fallback. Pure and synchronous; consumed at render time on the value
 * returned by `displayLeaveStatus` (display rule first, then label).
 */
export function leaveStatusLabel(status: LeaveStatus): string {
  return LeaveStatusLabelMap[status];
}
