import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { ILeaveService } from '../../modules/leave/index';
import type { LeaveRequestListItem } from '../../shared/types/index';
import { LeaveStatus, LeaveTypeCode } from '../../shared/types/index';
import { LeaveListPage } from './LeaveListPage';

function buildLeaveService(
  overrides: Partial<ILeaveService> = {},
): ILeaveService {
  return {
    list: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    submit: vi.fn(),
    approve: vi.fn(),
    reject: vi.fn(),
    cancel: vi.fn(),
    ...overrides,
  };
}

function buildListItem(
  overrides: Partial<LeaveRequestListItem> = {},
): LeaveRequestListItem {
  return {
    id: 'leave-1',
    employeeId: 'emp-1',
    employeeName: 'Ada Lovelace',
    leaveTypeCode: LeaveTypeCode.ANNUAL,
    startDate: new Date('2025-01-01T00:00:00.000Z'),
    endDate: new Date('2025-01-03T00:00:00.000Z'),
    requestedDays: 3,
    reason: null,
    status: LeaveStatus.SUBMITTED,
    approverId: null,
    approvalComment: null,
    submittedAt: null,
    decidedAt: null,
    cancelledBy: null,
    cancelledAt: null,
    reversesRequestId: null,
    reversed: false,
    reversedAt: null,
    ...overrides,
  };
}

function renderPage(leaveService: ILeaveService) {
  return render(
    <MemoryRouter>
      <LeaveListPage leaveService={leaveService} />
    </MemoryRouter>,
  );
}

describe('LeaveListPage', () => {
  it('renders a Request leave link to /leaves/new', async () => {
    const leaveService = buildLeaveService({
      list: vi.fn().mockResolvedValue([]),
    });

    renderPage(leaveService);

    await screen.findByText('No leave requests');
    const link = screen.getByRole('link', { name: 'Request leave' });
    expect(link).toHaveAttribute('href', '/leaves/new');
  });

  it('renders each leave request with a link to its detail page', async () => {
    const leaveService = buildLeaveService({
      list: vi.fn().mockResolvedValue([
        buildListItem({ id: 'leave-1', leaveTypeCode: LeaveTypeCode.ANNUAL }),
        buildListItem({ id: 'leave-2', leaveTypeCode: LeaveTypeCode.SICK }),
      ]),
    });

    renderPage(leaveService);

    const detailLink = await screen.findByRole('link', {
      name: LeaveTypeCode.ANNUAL,
    });
    expect(detailLink).toHaveAttribute('href', '/leaves/leave-1');
    expect(screen.getByRole('link', { name: LeaveTypeCode.SICK })).toHaveAttribute(
      'href',
      '/leaves/leave-2',
    );
  });

  it('renders Cancelled for a reversed row', async () => {
    const leaveService = buildLeaveService({
      list: vi.fn().mockResolvedValue([
        buildListItem({
          id: 'leave-1',
          status: LeaveStatus.APPROVED,
          reversed: true,
          reversedAt: '2025-02-01T00:00:00.000Z',
        }),
      ]),
    });

    renderPage(leaveService);

    const row = await screen.findByRole('listitem');
    expect(row).toHaveTextContent('Cancelled');
    expect(row).not.toHaveTextContent('Approved');
  });

  it('renders a non-reversed row with its own status unchanged', async () => {
    const leaveService = buildLeaveService({
      list: vi.fn().mockResolvedValue([
        buildListItem({
          id: 'leave-1',
          status: LeaveStatus.REJECTED,
          reversed: false,
        }),
      ]),
    });

    renderPage(leaveService);

    const row = await screen.findByRole('listitem');
    expect(row).toHaveTextContent('Rejected');
    expect(row).not.toHaveTextContent('Cancelled');
  });

  it('renders Cancelled for a request cancelled in place', async () => {
    const leaveService = buildLeaveService({
      list: vi.fn().mockResolvedValue([
        buildListItem({
          id: 'leave-1',
          status: LeaveStatus.CANCELLED,
          reversed: false,
        }),
      ]),
    });

    renderPage(leaveService);

    const row = await screen.findByRole('listitem');
    expect(row).toHaveTextContent('Cancelled');
  });

  it('renders a reversed request exactly once', async () => {
    const leaveService = buildLeaveService({
      list: vi.fn().mockResolvedValue([
        buildListItem({
          id: 'leave-1',
          leaveTypeCode: LeaveTypeCode.ANNUAL,
          status: LeaveStatus.APPROVED,
          reversed: true,
        }),
      ]),
    });

    renderPage(leaveService);

    await screen.findByRole('listitem');
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(
      screen.getAllByRole('link', { name: LeaveTypeCode.ANNUAL }),
    ).toHaveLength(1);
  });

  it('renders the human label for every stored status', async () => {
    const leaveService = buildLeaveService({
      list: vi.fn().mockResolvedValue([
        buildListItem({ id: 'leave-1', status: LeaveStatus.DRAFT }),
        buildListItem({ id: 'leave-2', status: LeaveStatus.SUBMITTED }),
        buildListItem({ id: 'leave-3', status: LeaveStatus.APPROVED }),
        buildListItem({ id: 'leave-4', status: LeaveStatus.REJECTED }),
        buildListItem({ id: 'leave-5', status: LeaveStatus.CANCELLED }),
      ]),
    });

    renderPage(leaveService);

    const rows = await screen.findAllByRole('listitem');
    expect(rows.map((row) => row.textContent)).toEqual([
      expect.stringContaining('Draft'),
      expect.stringContaining('Submitted'),
      expect.stringContaining('Approved'),
      expect.stringContaining('Rejected'),
      expect.stringContaining('Cancelled'),
    ]);
  });
});
