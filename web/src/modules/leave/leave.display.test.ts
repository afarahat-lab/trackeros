import { describe, expect, it } from 'vitest';
import { LeaveStatus } from '../../shared/types/index';
import { displayLeaveStatus, labelLeaveStatus } from './leave.display';

describe('labelLeaveStatus', () => {
  it('labels each LeaveStatus value with its exact canonical label', () => {
    expect(labelLeaveStatus(LeaveStatus.DRAFT)).toBe('Draft');
    expect(labelLeaveStatus(LeaveStatus.SUBMITTED)).toBe('Submitted');
    expect(labelLeaveStatus(LeaveStatus.APPROVED)).toBe('Approved');
    expect(labelLeaveStatus(LeaveStatus.REJECTED)).toBe('Rejected');
    expect(labelLeaveStatus(LeaveStatus.CANCELLED)).toBe('Cancelled');
  });

  it('is total over every LeaveStatus value, never undefined or empty', () => {
    // The ONE label rule must cover every status the enum can ever carry: a
    // gap would show a raw enum value on a surface instead of a label.
    for (const status of Object.values(LeaveStatus)) {
      expect(labelLeaveStatus(status)).toEqual(expect.any(String));
      expect(labelLeaveStatus(status).length).toBeGreaterThan(0);
    }
  });

  it('labels the RESULT of the reversal projection when composed', () => {
    // Composition order is display (reversal) first, label second: a reversed
    // row reads Cancelled even though its stored status is APPROVED.
    expect(
      labelLeaveStatus(displayLeaveStatus(LeaveStatus.APPROVED, true)),
    ).toBe('Cancelled');
    expect(
      labelLeaveStatus(displayLeaveStatus(LeaveStatus.APPROVED, false)),
    ).toBe('Approved');
  });
});