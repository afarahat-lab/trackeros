import { describe, expect, it } from 'vitest';
import { LeaveStatus } from '../../shared/types/index';
import { displayLeaveStatus, leaveStatusLabel } from './leave.display';

describe('leaveStatusLabel', () => {
  it('labels every stored LeaveStatus value', () => {
    expect(leaveStatusLabel(LeaveStatus.DRAFT)).toBe('Draft');
    expect(leaveStatusLabel(LeaveStatus.SUBMITTED)).toBe('Submitted');
    expect(leaveStatusLabel(LeaveStatus.APPROVED)).toBe('Approved');
    expect(leaveStatusLabel(LeaveStatus.REJECTED)).toBe('Rejected');
    expect(leaveStatusLabel(LeaveStatus.CANCELLED)).toBe('Cancelled');
  });

  it('labels the reversed projection of displayLeaveStatus', () => {
    expect(
      leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true)),
    ).toBe('Cancelled');
    expect(
      leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, false)),
    ).toBe('Approved');
  });
});