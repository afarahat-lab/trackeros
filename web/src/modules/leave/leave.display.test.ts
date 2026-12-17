import { describe, expect, it } from 'vitest';
import { LeaveStatus } from '../../shared/types/index';
import {
  displayLeaveStatus,
  labelLeaveStatus,
  LEAVE_STATUS_LABELS,
} from './leave.display';

const ALL_STATUSES: LeaveStatus[] = [
  LeaveStatus.DRAFT,
  LeaveStatus.SUBMITTED,
  LeaveStatus.APPROVED,
  LeaveStatus.REJECTED,
  LeaveStatus.CANCELLED,
];

describe('LEAVE_STATUS_LABELS', () => {
  it('maps every status to exactly one fixed label', () => {
    expect(LEAVE_STATUS_LABELS[LeaveStatus.DRAFT]).toBe('Draft');
    expect(LEAVE_STATUS_LABELS[LeaveStatus.SUBMITTED]).toBe('Submitted');
    expect(LEAVE_STATUS_LABELS[LeaveStatus.APPROVED]).toBe('Approved');
    expect(LEAVE_STATUS_LABELS[LeaveStatus.REJECTED]).toBe('Rejected');
    expect(LEAVE_STATUS_LABELS[LeaveStatus.CANCELLED]).toBe('Cancelled');
  });

  it('covers exactly the five values of the enum, nothing more', () => {
    expect(Object.keys(LEAVE_STATUS_LABELS).sort()).toEqual(
      [...ALL_STATUSES].sort(),
    );
  });
});

describe('labelLeaveStatus', () => {
  it('returns the label for every LeaveStatus value', () => {
    expect(labelLeaveStatus(LeaveStatus.DRAFT)).toBe('Draft');
    expect(labelLeaveStatus(LeaveStatus.SUBMITTED)).toBe('Submitted');
    expect(labelLeaveStatus(LeaveStatus.APPROVED)).toBe('Approved');
    expect(labelLeaveStatus(LeaveStatus.REJECTED)).toBe('Rejected');
    expect(labelLeaveStatus(LeaveStatus.CANCELLED)).toBe('Cancelled');
  });

  /**
   * The composition the leave list renders: a row's displayed status is
   * `displayLeaveStatus(status, reversed)`, spelled by `labelLeaveStatus`.
   * A reversed row projects to CANCELLED whatever its stored status, so its
   * label is always 'Cancelled' — and a non-reversed row labels its own
   * stored status unchanged.
   */
  it('composes with displayLeaveStatus: a reversed row always labels Cancelled', () => {
    for (const status of ALL_STATUSES) {
      expect(labelLeaveStatus(displayLeaveStatus(status, true))).toBe(
        'Cancelled',
      );
      expect(labelLeaveStatus(displayLeaveStatus(status, false))).toBe(
        LEAVE_STATUS_LABELS[status],
      );
    }
  });
});