import { describe, expect, it } from 'vitest';
import { LeaveStatus } from '../../shared/types/index';
import { displayLeaveStatus } from './leave.display';
import { LEAVE_STATUS_LABELS, leaveStatusLabel } from './leave.labels';

describe('leaveStatusLabel', () => {
  it('labels every LeaveStatus value', () => {
    expect(leaveStatusLabel(LeaveStatus.DRAFT)).toBe('Draft');
    expect(leaveStatusLabel(LeaveStatus.SUBMITTED)).toBe('Submitted');
    expect(leaveStatusLabel(LeaveStatus.APPROVED)).toBe('Approved');
    expect(leaveStatusLabel(LeaveStatus.REJECTED)).toBe('Rejected');
    expect(leaveStatusLabel(LeaveStatus.CANCELLED)).toBe('Cancelled');
  });

  it('maps each status to its exact label in the exported map', () => {
    expect(LEAVE_STATUS_LABELS[LeaveStatus.DRAFT]).toBe('Draft');
    expect(LEAVE_STATUS_LABELS[LeaveStatus.SUBMITTED]).toBe('Submitted');
    expect(LEAVE_STATUS_LABELS[LeaveStatus.APPROVED]).toBe('Approved');
    expect(LEAVE_STATUS_LABELS[LeaveStatus.REJECTED]).toBe('Rejected');
    expect(LEAVE_STATUS_LABELS[LeaveStatus.CANCELLED]).toBe('Cancelled');
  });

  it('labels a reversed request Cancelled for every status', () => {
    for (const status of Object.values(LeaveStatus)) {
      expect(leaveStatusLabel(displayLeaveStatus(status, true))).toBe('Cancelled');
    }
  });

  it('labels a non-reversed request with its own status label', () => {
    for (const status of Object.values(LeaveStatus)) {
      expect(leaveStatusLabel(displayLeaveStatus(status, false))).toBe(
        LEAVE_STATUS_LABELS[status],
      );
    }
  });
});
