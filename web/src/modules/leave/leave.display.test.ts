import { describe, expect, it } from 'vitest';
import { LeaveStatus } from '../../shared/types/index';
import { displayLeaveStatus, leaveStatusLabel } from './leave.display';

describe('leaveStatusLabel', () => {
  it('maps DRAFT to Draft', () => {
    expect(leaveStatusLabel(LeaveStatus.DRAFT)).toBe('Draft');
  });

  it('maps SUBMITTED to Submitted', () => {
    expect(leaveStatusLabel(LeaveStatus.SUBMITTED)).toBe('Submitted');
  });

  it('maps APPROVED to Approved', () => {
    expect(leaveStatusLabel(LeaveStatus.APPROVED)).toBe('Approved');
  });

  it('maps REJECTED to Rejected', () => {
    expect(leaveStatusLabel(LeaveStatus.REJECTED)).toBe('Rejected');
  });

  it('maps CANCELLED to Cancelled', () => {
    expect(leaveStatusLabel(LeaveStatus.CANCELLED)).toBe('Cancelled');
  });

  it('labels the displayed status of a reversed APPROVED row as Cancelled', () => {
    expect(leaveStatusLabel(displayLeaveStatus(LeaveStatus.APPROVED, true))).toBe(
      'Cancelled',
    );
  });
});
