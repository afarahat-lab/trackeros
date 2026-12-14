import { describe, expect, it } from 'vitest';
import { LeaveStatus } from '../../shared/types/index';
import { displayLeaveStatus, leaveStatusLabel } from './leave.display';

const EXPECTED_LABELS: Record<LeaveStatus, string> = {
  [LeaveStatus.DRAFT]: 'Draft',
  [LeaveStatus.SUBMITTED]: 'Submitted',
  [LeaveStatus.APPROVED]: 'Approved',
  [LeaveStatus.REJECTED]: 'Rejected',
  [LeaveStatus.CANCELLED]: 'Cancelled',
};

describe('leaveStatusLabel', () => {
  it('maps each LeaveStatus value to its human-readable label', () => {
    expect(leaveStatusLabel(LeaveStatus.DRAFT)).toBe('Draft');
    expect(leaveStatusLabel(LeaveStatus.SUBMITTED)).toBe('Submitted');
    expect(leaveStatusLabel(LeaveStatus.APPROVED)).toBe('Approved');
    expect(leaveStatusLabel(LeaveStatus.REJECTED)).toBe('Rejected');
    expect(leaveStatusLabel(LeaveStatus.CANCELLED)).toBe('Cancelled');
  });

  it('labels every non-reversed row by its stored status', () => {
    for (const status of Object.values(LeaveStatus)) {
      expect(leaveStatusLabel(displayLeaveStatus(status, false))).toBe(
        EXPECTED_LABELS[status],
      );
    }
  });

  it('labels every reversed row Cancelled via the displayLeaveStatus composition', () => {
    for (const status of Object.values(LeaveStatus)) {
      expect(leaveStatusLabel(displayLeaveStatus(status, true))).toBe(
        'Cancelled',
      );
    }
  });
});