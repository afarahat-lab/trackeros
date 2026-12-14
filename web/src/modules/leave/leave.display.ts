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
 * The human-readable label for a (displayed) leave status: the ONE home for
 * this rule. It is exported rather than inlined because more than one surface
 * renders a status — the employee's leave list, the manager's approvals queue
 * and the leave detail page — and a label spelled twice is a label that will
 * eventually be spelled inconsistently.
 *
 * It labels the RESULT of the reversal projection, so callers compose
 * `labelLeaveStatus(displayLeaveStatus(status, reversed))` — display first,
 * label second. It is a pure, stateless projection of a `LeaveStatus` onto
 * its exact display string: it relabels nothing in storage, mutates nothing,
 * and is total over every `LeaveStatus` value, never returning
 * undefined/null and never throwing.
 */
export function labelLeaveStatus(status: LeaveStatus): string {
  switch (status) {
    case LeaveStatus.DRAFT:
      return 'Draft';
    case LeaveStatus.SUBMITTED:
      return 'Submitted';
    case LeaveStatus.APPROVED:
      return 'Approved';
    case LeaveStatus.REJECTED:
      return 'Rejected';
    case LeaveStatus.CANCELLED:
      return 'Cancelled';
  }
}
