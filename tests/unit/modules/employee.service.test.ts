import { Employee, CreateEmployeeInput } from '../../../src/modules/employee';
import { IEmployeeRepository } from '../../../src/modules/employee';
import { EmployeeService } from '../../../src/modules/employee';
import { ValidationError, NotFoundError, ConflictError } from '../../../src/shared/errors';
import { EmployeeRole, EmploymentStatus } from '../../../src/shared/types';

class FakeEmployeeRepository implements IEmployeeRepository {
  private rows: Employee[] = [];
  private sequence = 0;
  findNamesByIdsCalls: string[][] = [];

  private nextId(): string {
    this.sequence += 1;
    return `emp-${this.sequence}`;
  }

  async create(input: CreateEmployeeInput): Promise<Employee> {
    const employee: Employee = {
      id: this.nextId(),
      ...input,
    };
    this.rows.push(employee);
    return employee;
  }

  async findById(id: string): Promise<Employee | null> {
    return this.rows.find((e) => e.id === id) ?? null;
  }

  async findByEmployeeNumber(employeeNumber: string): Promise<Employee | null> {
    return this.rows.find((e) => e.employeeNumber === employeeNumber) ?? null;
  }

  async findByEmail(email: string): Promise<Employee | null> {
    return this.rows.find((e) => e.email === email) ?? null;
  }

  async findByManagerId(managerId: string): Promise<Employee[]> {
    return this.rows.filter((e) => e.managerId === managerId);
  }

  async findNamesByIds(
    ids: string[]
  ): Promise<Array<{ id: string; firstName: string; lastName: string }>> {
    this.findNamesByIdsCalls.push(ids);
    return this.rows
      .filter((e) => ids.includes(e.id))
      .map((e) => ({ id: e.id, firstName: e.firstName, lastName: e.lastName }));
  }
}

function makeInput(overrides: Partial<CreateEmployeeInput> = {}): CreateEmployeeInput {
  return {
    employeeNumber: 'EMP-001',
    firstName: 'Ada',
    lastName: 'Lovelace',
    email: 'ada@example.com',
    role: EmployeeRole.EMPLOYEE,
    managerId: null,
    department: 'Engineering',
    hireDate: new Date('2020-01-01T00:00:00.000Z'),
    terminationDate: null,
    employmentStatus: EmploymentStatus.ACTIVE,
    passwordHash: null,
    ...overrides,
  };
}

describe('EmployeeService', () => {
  let repository: FakeEmployeeRepository;
  let service: EmployeeService;

  beforeEach(() => {
    repository = new FakeEmployeeRepository();
    service = new EmployeeService(repository);
  });

  describe('createEmployee', () => {
    it('returns an Employee whose id is defined and fields match input', async () => {
      const input = makeInput();
      const employee = await service.createEmployee(input);

      expect(employee.id).toBeDefined();
      expect(employee.employeeNumber).toBe(input.employeeNumber);
      expect(employee.firstName).toBe(input.firstName);
      expect(employee.lastName).toBe(input.lastName);
      expect(employee.email).toBe(input.email);
      expect(employee.role).toBe(input.role);
      expect(employee.managerId).toBe(input.managerId);
      expect(employee.department).toBe(input.department);
      expect(employee.hireDate).toBe(input.hireDate);
      expect(employee.terminationDate).toBe(input.terminationDate);
      expect(employee.employmentStatus).toBe(input.employmentStatus);
    });

    it('rejects invalid input (empty email) with ValidationError', async () => {
      const input = makeInput({ email: ' ' });
      await expect(service.createEmployee(input)).rejects.toThrow(ValidationError);
    });

    it('rejects duplicate employeeNumber with ConflictError', async () => {
      const input = makeInput();
      await service.createEmployee(input);

      const duplicate = makeInput({ email: 'other@example.com' });
      await expect(service.createEmployee(duplicate)).rejects.toThrow(ConflictError);
    });

    it('rejects duplicate email with ConflictError', async () => {
      const input = makeInput();
      await service.createEmployee(input);

      const duplicate = makeInput({ employeeNumber: 'EMP-002' });
      await expect(service.createEmployee(duplicate)).rejects.toThrow(ConflictError);
    });
  });

  describe('getEmployeeById', () => {
    it('returns the employee when found', async () => {
      const created = await service.createEmployee(makeInput());
      const found = await service.getEmployeeById(created.id);

      expect(found).toEqual(created);
    });

    it('throws NotFoundError when the id is unknown', async () => {
      await expect(service.getEmployeeById('nonexistent')).rejects.toThrow(NotFoundError);
    });
  });

  describe('getEmployeeByEmail', () => {
    it('returns the employee when found', async () => {
      const created = await service.createEmployee(makeInput());
      const found = await service.getEmployeeByEmail(created.email);

      expect(found).toEqual(created);
    });

    it('throws NotFoundError when the email is unknown', async () => {
      await expect(
        service.getEmployeeByEmail('unknown@example.com')
      ).rejects.toThrow(NotFoundError);
    });
  });

  describe('getEmployeesByManagerId', () => {
    it('returns the direct reports of a manager, and empty for an unknown manager', async () => {
      const manager = await service.createEmployee(makeInput({ role: EmployeeRole.MANAGER }));
      const directReport = await service.createEmployee(
        makeInput({ employeeNumber: 'EMP-002', email: 'report@example.com', managerId: manager.id })
      );
      await service.createEmployee(
        makeInput({ employeeNumber: 'EMP-003', email: 'other@example.com', managerId: null })
      );

      const reports = await service.getEmployeesByManagerId(manager.id);
      expect(reports).toEqual([directReport]);

      await expect(service.getEmployeesByManagerId('unknown-manager')).resolves.toEqual([]);
    });
  });

  describe('getEmployeeProfileById', () => {
    it('maps an Employee to an EmployeeProfile omitting passwordHash and terminationDate', async () => {
      const created = await service.createEmployee(
        makeInput({
          passwordHash: 'hashed-secret',
          terminationDate: new Date('2021-01-01T00:00:00.000Z'),
        })
      );

      const profile = await service.getEmployeeProfileById(created.id);

      expect(profile).toEqual({
        id: created.id,
        employeeNumber: created.employeeNumber,
        firstName: created.firstName,
        lastName: created.lastName,
        email: created.email,
        role: created.role,
        managerId: created.managerId,
        department: created.department,
        hireDate: created.hireDate,
        employmentStatus: created.employmentStatus,
      });
      expect(profile).not.toHaveProperty('passwordHash');
      expect(profile).not.toHaveProperty('terminationDate');
    });

    it('throws NotFoundError when the id is unknown', async () => {
      await expect(service.getEmployeeProfileById('nonexistent')).rejects.toThrow(NotFoundError);
    });
  });

  describe('getEmployeeNamesByIds', () => {
    it('resolves display names for existing ids in one batched call', async () => {
      const first = await service.createEmployee(makeInput());
      const second = await service.createEmployee(
        makeInput({
          employeeNumber: 'EMP-002',
          email: 'grace@example.com',
          firstName: 'Grace',
          lastName: 'Hopper',
        })
      );

      const names = await service.getEmployeeNamesByIds([first.id, second.id]);

      expect(names.get(first.id)).toBe('Ada Lovelace');
      expect(names.get(second.id)).toBe('Grace Hopper');
      expect(names.size).toBe(2);
      expect(repository.findNamesByIdsCalls).toEqual([[first.id, second.id]]);
    });

    it('omits unknown ids from the Map without throwing', async () => {
      const created = await service.createEmployee(makeInput());

      const names = await service.getEmployeeNamesByIds([created.id, 'unknown-id']);

      expect(names.size).toBe(1);
      expect(names.has(created.id)).toBe(true);
      expect(names.has('unknown-id')).toBe(false);
    });

    it('short-circuits on an empty ids array without touching the repository', async () => {
      await expect(service.getEmployeeNamesByIds([])).resolves.toEqual(new Map());

      expect(repository.findNamesByIdsCalls).toEqual([]);
    });

    it('composes the display name as exactly firstName + space + lastName', async () => {
      const created = await service.createEmployee(
        makeInput({ firstName: 'Alan', lastName: 'Turing' })
      );

      const names = await service.getEmployeeNamesByIds([created.id]);

      expect(names.get(created.id)).toBe('Alan Turing');
    });
  });
});
