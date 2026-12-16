import { describe, expect, it } from 'vitest';
import { LeaveStatus } from '../../shared/types/index';
import {
  displayLeaveStatus,
  leaveStatusLabel,
} from './leave.display';

describe('leaveStatusLabel', () => {
  it('maps every LeaveStatus value to its human-readable label', () => {
    expect(leaveStatusLabel(LeaveStatus.DRAFT)).toBe('Draft');
    expect(leaveStatusLabel(LeaveStatus.SUBMITTED)).toBe('Submitted');
    expect(leaveStatusLabel(LeaveStatus.APPROVED)).toBe('Approved');
    expect(leaveStatusLabel(LeaveStatus.REJECTED)).toBe('Rejected');
    expect(leaveStatusLabel(LeaveStatus.CANCELLED)).toBe('Cancelled');
  });

  it('composes with displayLeaveStatus: a reversed APPROVED row reads Cancelled', () => {
    expect(
      leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true)),
    ).toBe('Cancelled');
  });

  it('is total over every LeaveStatus value and never returns undefined', () => {
    for (const status of Object.values(LeaveStatus)) {
      const label = leaveStatusLabel(status);
      expect(label).toBeTypeOf('string');
      expect(label.length).toBeGreaterThan(0);
    }
  });
});