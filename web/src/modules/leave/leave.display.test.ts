import { describe, expect, it } from 'vitest';
import { LeaveStatus } from '../../shared/types/index';
import { displayLeaveStatus, leaveStatusLabel } from './leave.display';

describe('leaveStatusLabel', () => {
  it('labels every status with its fixed string', () => {
    expect(leaveStatusLabel(LeaveStatus.DRAFT)).toBe('Draft');
    expect(leaveStatusLabel(LeaveStatus.SUBMITTED)).toBe('Submitted');
    expect(leaveStatusLabel(LeaveStatus.APPROVED)).toBe('Approved');
    expect(leaveStatusLabel(LeaveStatus.REJECTED)).toBe('Rejected');
    expect(leaveStatusLabel(LeaveStatus.CANCELLED)).toBe('Cancelled');
  });

  /**
   * The label is applied to the DISPLAYED status, never the stored one: the
   * display rule runs first, then the label. A reversed APPROVED row renders
   * 'Cancelled' — and renders 'Approved' only when it is not reversed.
   */
  it('labels the displayed status: display rule first, then label', () => {
    expect(leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true))).toBe(
      'Cancelled',
    );
    expect(leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, false))).toBe(
      'Approved',
    );
  });
});