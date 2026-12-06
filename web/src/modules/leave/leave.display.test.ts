import { describe, expect, it } from 'vitest';
import { LeaveStatus } from '../../shared/types/index';
import {
  displayLeaveStatus,
  labelLeaveStatus,
  LeaveStatusLabelMap,
} from './leave.display';

describe('labelLeaveStatus', () => {
  it('labels every displayed status', () => {
    expect(labelLeaveStatus(LeaveStatus.DRAFT)).toBe('Draft');
    expect(labelLeaveStatus(LeaveStatus.SUBMITTED)).toBe('Submitted');
    expect(labelLeaveStatus(LeaveStatus.APPROVED)).toBe('Approved');
    expect(labelLeaveStatus(LeaveStatus.REJECTED)).toBe('Rejected');
    expect(labelLeaveStatus(LeaveStatus.CANCELLED)).toBe('Cancelled');
  });

  it('composes with the reversal projection', () => {
    expect(labelLeaveStatus(displayLeaveStatus(LeaveStatus.APPROVED, true))).toBe('Cancelled');
  });

  /**
   * The drift guard: an out-of-enum status can only reach the client when the
   * server's enum has moved ahead of it. The property under test is not "the
   * raw value comes back" — it is "the render does not throw", the same
   * fallback contract as `actionLabels` on the leave detail page.
   */
  it('falls back to the raw value on enum drift, rather than throwing', () => {
    const drifted = 'PENDING' as LeaveStatus;
    expect(labelLeaveStatus(drifted)).toBe('PENDING');
  });
});

describe('LeaveStatusLabelMap', () => {
  it('is total over the enum, with no extra key', () => {
    expect(Object.keys(LeaveStatusLabelMap).sort()).toEqual([
      'APPROVED',
      'CANCELLED',
      'DRAFT',
      'REJECTED',
      'SUBMITTED',
    ]);
  });
});
