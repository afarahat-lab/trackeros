import { describe, expect, it } from 'vitest';
import { LeaveStatus } from '../../shared/types/index';
import { displayLeaveStatus, leaveStatusLabel } from './leave.display';

describe('leaveStatusLabel', () => {
  it('maps every LeaveStatus member to its human-readable label', () => {
    expect(leaveStatusLabel(LeaveStatus.DRAFT)).toBe('Draft');
    expect(leaveStatusLabel(LeaveStatus.SUBMITTED)).toBe('Submitted');
    expect(leaveStatusLabel(LeaveStatus.APPROVED)).toBe('Approved');
    expect(leaveStatusLabel(LeaveStatus.REJECTED)).toBe('Rejected');
    expect(leaveStatusLabel(LeaveStatus.CANCELLED)).toBe('Cancelled');
  });

  it('labels the displayed status of a reversed row as Cancelled', () => {
    expect(
      leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true)),
    ).toBe('Cancelled');
  });

  it('labels a non-reversed row with its own stored status', () => {
    expect(
      leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, false)),
    ).toBe('Approved');
  });
});