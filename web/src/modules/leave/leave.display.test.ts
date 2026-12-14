import { describe, expect, it } from 'vitest';
import { LeaveStatus } from '../../shared/types/index';
import {
  LEAVE_STATUS_LABELS,
  displayLeaveStatus,
  leaveStatusLabel,
} from './leave.display';

describe('LEAVE_STATUS_LABELS', () => {
  it('maps each LeaveStatus value to its human-readable label', () => {
    expect(LEAVE_STATUS_LABELS[LeaveStatus.DRAFT]).toBe('Draft');
    expect(LEAVE_STATUS_LABELS[LeaveStatus.SUBMITTED]).toBe('Submitted');
    expect(LEAVE_STATUS_LABELS[LeaveStatus.APPROVED]).toBe('Approved');
    expect(LEAVE_STATUS_LABELS[LeaveStatus.REJECTED]).toBe('Rejected');
    expect(LEAVE_STATUS_LABELS[LeaveStatus.CANCELLED]).toBe('Cancelled');
  });

  it('is total over every LeaveStatus value, with no empty label', () => {
    for (const status of Object.values(LeaveStatus)) {
      expect(typeof LEAVE_STATUS_LABELS[status]).toBe('string');
      expect(LEAVE_STATUS_LABELS[status].length).toBeGreaterThan(0);
    }
  });
});

describe('leaveStatusLabel', () => {
  it('returns the label for each status', () => {
    expect(leaveStatusLabel(LeaveStatus.DRAFT)).toBe('Draft');
    expect(leaveStatusLabel(LeaveStatus.SUBMITTED)).toBe('Submitted');
    expect(leaveStatusLabel(LeaveStatus.APPROVED)).toBe('Approved');
    expect(leaveStatusLabel(LeaveStatus.REJECTED)).toBe('Rejected');
    expect(leaveStatusLabel(LeaveStatus.CANCELLED)).toBe('Cancelled');
  });

  /**
   * The composition surfaces actually render: the projection decides which
   * status applies, the label map decides what it is called. A reversed
   * request is stored APPROVED but must read 'Cancelled', never 'APPROVED'.
   */
  it('labels the projection output, so a reversed request shows Cancelled', () => {
    expect(leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true))).toBe(
      'Cancelled',
    );
    expect(leaveStatusLabel(displayLeaveStatus(LeaveStatus.REJECTED, true))).toBe(
      'Cancelled',
    );
    expect(
      leaveStatusLabel(displayLeaveStatus(LeaveStatus.SUBMITTED, false)),
    ).toBe('Submitted');
  });
});
