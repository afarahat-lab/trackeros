import { describe, expect, it } from 'vitest';
import { LeaveStatus } from '../../shared/types/index';
import { displayLeaveStatus, leaveStatusLabel } from './leave.display';

describe('leaveStatusLabel', () => {
  it('labels each LeaveStatus member with its display text', () => {
    expect(leaveStatusLabel(LeaveStatus.DRAFT)).toBe('Draft');
    expect(leaveStatusLabel(LeaveStatus.SUBMITTED)).toBe('Submitted');
    expect(leaveStatusLabel(LeaveStatus.APPROVED)).toBe('Approved');
    expect(leaveStatusLabel(LeaveStatus.REJECTED)).toBe('Rejected');
    expect(leaveStatusLabel(LeaveStatus.CANCELLED)).toBe('Cancelled');
  });

  /**
   * Totality sweep: every member of `LeaveStatus` yields a non-empty label.
   *
   * The backing `Record<LeaveStatus, string>` makes a missing label a compile
   * error; this asserts the runtime side of the same property, so an enum
   * member that later loses its mapping (or an unrecognised value cast into
   * the enum) fails here rather than rendering nothing.
   */
  it('is total over LeaveStatus: every member yields a non-empty label', () => {
    for (const status of Object.values(LeaveStatus)) {
      expect(leaveStatusLabel(status)).not.toBe('');
    }
  });

  /**
   * The composed projection a row renders: the display rule applies first, so
   * a reversed row is labelled as CANCELLED ("Cancelled") regardless of its
   * stored status, while a non-reversed row keeps its own status's label.
   */
  it('labels the post-display status of the composition', () => {
    expect(
      leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true)),
    ).toBe('Cancelled');
    expect(
      leaveStatusLabel(displayLeaveStatus(LeaveStatus.REJECTED, false)),
    ).toBe('Rejected');
  });
});