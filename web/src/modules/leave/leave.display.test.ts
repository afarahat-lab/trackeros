import { describe, expect, it } from 'vitest';
import { LeaveStatus } from '../../shared/types/index';
import { displayLeaveStatus, leaveStatusLabel } from './leave.display';

describe('leaveStatusLabel', () => {
  it('maps each LeaveStatus to its label', () => {
    expect(leaveStatusLabel(LeaveStatus.DRAFT)).toBe('Draft');
    expect(leaveStatusLabel(LeaveStatus.SUBMITTED)).toBe('Submitted');
    expect(leaveStatusLabel(LeaveStatus.APPROVED)).toBe('Approved');
    expect(leaveStatusLabel(LeaveStatus.REJECTED)).toBe('Rejected');
    expect(leaveStatusLabel(LeaveStatus.CANCELLED)).toBe('Cancelled');
  });

  /**
   * The reason this rule has one home.
   *
   * Pages render the label of the DISPLAY status — `displayLeaveStatus` applied
   * first — so a reversed row reads Cancelled even though its stored status is
   * APPROVED. The label map itself never sees `reversed`; the display rule owns it.
   */
  it('labels a reversed request Cancelled', () => {
    expect(
      leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true)),
    ).toBe('Cancelled');
  });
});