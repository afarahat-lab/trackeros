import { describe, expect, it } from 'vitest';
import { LeaveStatus } from '../../shared/types/index';
import { displayLeaveStatus, leaveStatusLabel } from './leave.display';

describe('leaveStatusLabel', () => {
  it('labels every stored LeaveStatus value', () => {
    expect(leaveStatusLabel[LeaveStatus.DRAFT]).toBe('Draft');
    expect(leaveStatusLabel[LeaveStatus.SUBMITTED]).toBe('Submitted');
    expect(leaveStatusLabel[LeaveStatus.APPROVED]).toBe('Approved');
    expect(leaveStatusLabel[LeaveStatus.REJECTED]).toBe('Rejected');
    expect(leaveStatusLabel[LeaveStatus.CANCELLED]).toBe('Cancelled');
  });

  /**
   * The composition the page renders: the label is applied to the DISPLAYED
   * status, never the stored one. A reversed APPROVED request shows
   * 'Cancelled' while its stored status stays APPROVED (GP-008).
   */
  it('labels the displayed status of a reversed row, not its stored status', () => {
    expect(leaveStatusLabel[displayLeaveStatus(LeaveStatus.APPROVED, true)]).toBe(
      'Cancelled',
    );
    expect(
      leaveStatusLabel[displayLeaveStatus(LeaveStatus.APPROVED, false)],
    ).toBe('Approved');
  });
});