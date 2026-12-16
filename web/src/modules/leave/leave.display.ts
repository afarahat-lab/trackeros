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
 * The ONE home for the human-readable label of a `LeaveStatus` value.
 *
 * Declared exhaustively over all five enum values (`Record<LeaveStatus, string>`,
 * never `Partial`), so a future sixth `LeaveStatus` member is a compile error
 * here — not a raw enum value rendered on a page. Static data only: the map
 * carries no behaviour of its own and is read only through `leaveStatusLabel`.
 * It is a render-time projection — never persisted, never sent over the wire,
 * and never written back into any view field (GP-008). The English strings are
 * final: no localization layer is planned for status labels.
 */
export const LeaveStatusLabel: Record<LeaveStatus, string> = {
  [LeaveStatus.DRAFT]: 'Draft',
  [LeaveStatus.SUBMITTED]: 'Submitted',
  [LeaveStatus.APPROVED]: 'Approved',
  [LeaveStatus.REJECTED]: 'Rejected',
  [LeaveStatus.CANCELLED]: 'Cancelled',
};

/**
 * The total accessor over `LeaveStatusLabel` and the ONLY way any page obtains
 * a status label — no page spells a label literal itself or indexes the map
 * directly.
 *
 * Pure and total over `LeaveStatus`: no I/O, no state, no locale, no branching
 * on role or page. Indexing the exhaustive Record returns the exact label
 * string — never `undefined`, never the raw enum value — with no default branch
 * and no `?? status` fallback: totality is enforced by construction.
 */
export function leaveStatusLabel(status: LeaveStatus): string {
  return LeaveStatusLabel[status];
}
