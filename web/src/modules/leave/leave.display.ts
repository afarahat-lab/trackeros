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
 * The human label for a displayed status, keyed by the raw `LeaveStatus` enum.
 *
 * Total over the enum with no fallback key: adding or removing a `LeaveStatus`
 * member is a compile error here, so the label surface cannot silently go
 * blank when the enum grows. Like `displayLeaveStatus`, this is render-time
 * projection only — it is never persisted, never crosses the wire, and is
 * never a `?status=` filter value (those speak the raw enum, GP-008).
 */
export const LeaveStatusLabelMap: Record<LeaveStatus, string> = {
  DRAFT: 'Draft',
  SUBMITTED: 'Submitted',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
};

/**
 * The label for a displayed status — the accessor over `LeaveStatusLabelMap`.
 *
 * Takes only the DISPLAYED status: the reversal projection is
 * `displayLeaveStatus`'s job, and composing the two is the caller's one-liner
 * (`labelLeaveStatus(displayLeaveStatus(row.status, row.reversed))`).
 *
 * The `?? displayed` branch is unreachable for any value the type system
 * admits; it exists so server/client enum drift degrades to the raw value
 * rendering (the same `map[key] ?? key` guard as `actionLabels` on the leave
 * detail page) instead of throwing at render time.
 */
export function labelLeaveStatus(displayed: LeaveStatus): string {
  return LeaveStatusLabelMap[displayed] ?? displayed;
}
