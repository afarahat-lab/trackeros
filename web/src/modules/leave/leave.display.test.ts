import { describe, expect, it } from 'vitest';
import { LeaveStatus } from '../../shared/types/index';
import { displayLeaveStatusLabel, leaveStatusLabel } from './leave.display';

describe('leaveStatusLabel', () => {
  it('maps every LeaveStatus value to its exact label', () => {
    expect(leaveStatusLabel[LeaveStatus.DRAFT]).toBe('Draft');
    expect(leaveStatusLabel[LeaveStatus.SUBMITTED]).toBe('Submitted');
    expect(leaveStatusLabel[LeaveStatus.APPROVED]).toBe('Approved');
    expect(leaveStatusLabel[LeaveStatus.REJECTED]).toBe('Rejected');
    expect(leaveStatusLabel[LeaveStatus.CANCELLED]).toBe('Cancelled');
  });

  it('is total over every LeaveStatus value', () => {
    expect(Object.keys(leaveStatusLabel)).toHaveLength(
      Object.values(LeaveStatus).length,
    );
    for (const status of Object.values(LeaveStatus)) {
      expect(leaveStatusLabel[status]).toEqual(expect.any(String));
    }
  });
});

describe('displayLeaveStatusLabel', () => {
  it("renders 'Cancelled' for a reversed request, whatever its stored status", () => {
    expect(displayLeaveStatusLabel(LeaveStatus.APPROVED, true)).toBe(
      'Cancelled',
    );
    expect(displayLeaveStatusLabel(LeaveStatus.REJECTED, true)).toBe(
      'Cancelled',
    );
    expect(displayLeaveStatusLabel(LeaveStatus.SUBMITTED, true)).toBe(
      'Cancelled',
    );
  });

  it('labels the stored status verbatim when the request is not reversed', () => {
    expect(displayLeaveStatusLabel(LeaveStatus.SUBMITTED, false)).toBe(
      'Submitted',
    );
    expect(displayLeaveStatusLabel(LeaveStatus.DRAFT, false)).toBe('Draft');
    expect(displayLeaveStatusLabel(LeaveStatus.APPROVED, false)).toBe(
      'Approved',
    );
    expect(displayLeaveStatusLabel(LeaveStatus.CANCELLED, false)).toBe(
      'Cancelled',
    );
  });

  it('is total over every LeaveStatus value for both boolean inputs', () => {
    for (const status of Object.values(LeaveStatus)) {
      expect(displayLeaveStatusLabel(status, false)).toBe(
        leaveStatusLabel[status],
      );
      expect(displayLeaveStatusLabel(status, true)).toBe('Cancelled');
    }
  });
});