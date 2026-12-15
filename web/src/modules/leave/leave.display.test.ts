import { describe, expect, it } from 'vitest';
import { LeaveStatus } from '../../shared/types/index';
import { displayLeaveStatus, leaveStatusLabel } from './leave.display';

describe('leaveStatusLabel', () => {
  it('labels every LeaveStatus value', () => {
    expect(leaveStatusLabel(LeaveStatus.DRAFT)).toBe('Draft');
    expect(leaveStatusLabel(LeaveStatus.SUBMITTED)).toBe('Submitted');
    expect(leaveStatusLabel(LeaveStatus.APPROVED)).toBe('Approved');
    expect(leaveStatusLabel(LeaveStatus.REJECTED)).toBe('Rejected');
    expect(leaveStatusLabel(LeaveStatus.CANCELLED)).toBe('Cancelled');
  });

  /**
   * The map is exhaustive by type, so this is the runtime echo of that guarantee:
   * no status falls through to its raw enum member.
   */
  it('never returns the raw enum member', () => {
    for (const status of Object.values(LeaveStatus)) {
      expect(leaveStatusLabel(status)).not.toBe(status);
    }
  });

  /**
   * The composition every render site uses: display first (a reversal resolves
   * the displayed status), then label. A reversed APPROVED row therefore reads
   * 'Cancelled', never 'Approved'.
   */
  it('labels the DISPLAYED status: a reversed APPROVED row reads Cancelled', () => {
    expect(leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true))).toBe(
      'Cancelled',
    );
  });
});