import { describe, expect, it } from 'vitest';
import { LeaveStatus } from '../../shared/types/index';
import { displayLeaveStatus, leaveStatusLabel } from './leave.display';

describe('leaveStatusLabel', () => {
  it('maps every stored status to its display label', () => {
    expect(leaveStatusLabel(LeaveStatus.DRAFT)).toBe('Draft');
    expect(leaveStatusLabel(LeaveStatus.SUBMITTED)).toBe('Submitted');
    expect(leaveStatusLabel(LeaveStatus.APPROVED)).toBe('Approved');
    expect(leaveStatusLabel(LeaveStatus.REJECTED)).toBe('Rejected');
    expect(leaveStatusLabel(LeaveStatus.CANCELLED)).toBe('Cancelled');
  });

  it('labels a reversed APPROVED row as Cancelled, not Approved', () => {
    const displayed = displayLeaveStatus(LeaveStatus.APPROVED, true);
    expect(leaveStatusLabel(displayed)).toBe('Cancelled');
    expect(leaveStatusLabel(displayed)).not.toBe('Approved');
  });
});
