import { LeaveStatus } from '../../shared/types/index';

/**
 * The human-readable label for every stored leave status.
 *
 * The ONE home for this mapping. It is exported rather than inlined because more
 * than one surface renders a status — the employee's leave list, the manager's
 * approvals queue and the single-request detail — and a mapping expressed twice
 * is a mapping that will eventually be expressed inconsistently.
 *
 * It is a static, immutable value, never persisted, never sent over the wire and
 * never mutated at runtime. `Record<LeaveStatus, string>` makes it TOTAL over the
 * status type: a missing label is a compile error, so there is no runtime
 * fallback, no default branch and no "display the stored value unchanged" path.
 */
export const LEAVE_STATUS_LABELS: Record<LeaveStatus, string> = {
  [LeaveStatus.DRAFT]: 'Draft',
  [LeaveStatus.SUBMITTED]: 'Submitted',
  [LeaveStatus.APPROVED]: 'Approved',
  [LeaveStatus.REJECTED]: 'Rejected',
  [LeaveStatus.CANCELLED]: 'Cancelled',
};

/**
 * The total lookup of a stored leave status onto its human-readable label, and
 * the ONLY way any surface obtains a label.
 *
 * The ONE home for this rule. It is a pure function of one `LeaveStatus`: it
 * knows nothing about reversal (the reversal projection `displayLeaveStatus` is
 * applied FIRST, and this labels its result), performs no I/O, mutates nothing
 * and persists nothing. Being total over `LeaveStatus`, it never throws and has
 * no error path.
 */
export function leaveStatusLabel(status: LeaveStatus): string {
  return LEAVE_STATUS_LABELS[status];
}
