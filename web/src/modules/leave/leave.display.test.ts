import { describe, expect, it } from 'vitest';
import { LeaveStatus } from '../../shared/types/index';
import { displayLeaveStatus, leaveStatusLabel } from './leave.display';

describe('leaveStatusLabel', () => {
  it('labels every LeaveStatus value', () => {
    expect(leaveStatusLabel(LeaveStatus.DRAFT)).toBe('Draft');
    expect(leaveStatusLabel(LeaveStatus.SUBMITTED)).toBe('Submitted');
    expect(leaveStatusLabel(LeaveStatus.APPROVED)).toBe('Approved');
    expect(leaveStatusLabel(LeaveStatus.REJECTED)).toBe('Rejected');
    expect(leaveStatusLabel(LeaveStatus.CANCELLED)).toBe('Cancelled');
  });

  /**
   * The reversed -> CANCELLED rule lives in `displayLeaveStatus` alone; the
   * label accessor labels whatever status it is GIVEN. The composition is the
   * call site's job: display first, label the displayed status — which is how
   * the page renders a reversed row as 'Cancelled'.
   */
  it('labels a reversed row Cancelled when displayLeaveStatus is applied first', () => {
    const displayed = displayLeaveStatus(LeaveStatus.APPROVED, true);
    expect(leaveStatusLabel(displayed)).toBe('Cancelled');
    expect(leaveStatusLabel(LeaveStatus.APPROVED)).toBe('Approved');
  });

  it('labels a non-reversed row by its own status', () => {
    const displayed = displayLeaveStatus(LeaveStatus.SUBMITTED, false);
    expect(leaveStatusLabel(displayed)).toBe('Submitted');
  });
});
