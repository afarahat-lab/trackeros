import { describe, expect, it } from 'vitest';
import { LeaveStatus } from '../../shared/types/index';
import { displayLeaveStatus, leaveStatusLabel } from './leave.display';

describe('leaveStatusLabel', () => {
  it('maps each LeaveStatus to its exact human-readable label', () => {
    expect(leaveStatusLabel(LeaveStatus.DRAFT)).toBe('Draft');
    expect(leaveStatusLabel(LeaveStatus.SUBMITTED)).toBe('Submitted');
    expect(leaveStatusLabel(LeaveStatus.APPROVED)).toBe('Approved');
    expect(leaveStatusLabel(LeaveStatus.REJECTED)).toBe('Rejected');
    expect(leaveStatusLabel(LeaveStatus.CANCELLED)).toBe('Cancelled');
  });

  it('is total over every LeaveStatus value and never leaks the raw enum', () => {
    for (const status of Object.values(LeaveStatus)) {
      expect(leaveStatusLabel(status)).not.toBe(status);
    }
  });

  it('labels the displayed status of a reversed request as Cancelled', () => {
    for (const status of Object.values(LeaveStatus)) {
      expect(leaveStatusLabel(displayLeaveStatus(status, true))).toBe(
        'Cancelled',
      );
    }
  });
});