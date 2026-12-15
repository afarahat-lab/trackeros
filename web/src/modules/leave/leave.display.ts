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
 * Human-readable label text for every `LeaveStatus`, keyed by the enum member.
 *
 * Module-private by design: this record is the ONE home for status label text,
 * and its only public realization is `leaveStatusLabel` below. The exhaustive
 * `Record<LeaveStatus, string>` typing makes a sixth `LeaveStatus` value
 * without a label a compile error, not a runtime fallback — the same
 * "one home, checked by the compiler" discipline `displayLeaveStatus` applies
 * to the display rule itself.
 */
const LEAVE_STATUS_LABELS: Record<LeaveStatus, string> = {
  [LeaveStatus.DRAFT]: 'Draft',
  [LeaveStatus.SUBMITTED]: 'Submitted',
  [LeaveStatus.APPROVED]: 'Approved',
  [LeaveStatus.REJECTED]: 'Rejected',
  [LeaveStatus.CANCELLED]: 'Cancelled',
};

/**
 * The human-readable label for a leave request's displayed status.
 *
 * Pure projection: total over every `LeaveStatus` value, idempotent, declared
 * to return `string` (never undefined) because the backing record is
 * exhaustive. Callers compose it with `displayLeaveStatus` —
 * `leaveStatusLabel(displayLeaveStatus(status, reversed))` — so the label is
 * always read from the POST-display-rule status: a reversed row reads
 * "Cancelled", otherwise the row reads its own stored status's label. This is
 * a display concern, not a transport concern, so no service method carries it.
 */
export function leaveStatusLabel(status: LeaveStatus): string {
  return LEAVE_STATUS_LABELS[status];
}
