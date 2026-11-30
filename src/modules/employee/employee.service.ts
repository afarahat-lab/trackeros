import { EmployeeRole, EmploymentStatus, EmployeeProfile } from '../../shared/types';
import { ValidationError, NotFoundError, ConflictError } from '../../shared/errors';
import { Employee, CreateEmployeeInput } from './employee.model';
import { IEmployeeRepository } from './employee.repository.interface';
import { IEmployeeService } from './employee.service.interface';

function toEmployeeProfile(employee: Employee): EmployeeProfile {
  return {
    id: employee.id,
    employeeNumber: employee.employeeNumber,
    firstName: employee.firstName,
    lastName: employee.lastName,
    email: employee.email,
    role: employee.role,
    managerId: employee.managerId,
    department: employee.department,
    hireDate: employee.hireDate,
    employmentStatus: employee.employmentStatus,
  };
}

// The single source of the employee display-name policy (owner ruling
// 2026-11-29 #4): the name is derived here at read time and never persisted.
function toDisplayName(employee: Employee): string {
  return `${employee.firstName} ${employee.lastName}`;
}

export class EmployeeService implements IEmployeeService {
  constructor(private readonly repository: IEmployeeRepository) {}

  async createEmployee(input: CreateEmployeeInput): Promise<Employee> {
    this.validate(input);

    const existingNumber = await this.repository.findByEmployeeNumber(input.employeeNumber);
    if (existingNumber) {
      throw new ConflictError('Employee number already exists');
    }

    const existingEmail = await this.repository.findByEmail(input.email);
    if (existingEmail) {
      throw new ConflictError('Email already exists');
    }

    return this.repository.create(input);
  }

  async getEmployeeById(id: string): Promise<Employee> {
    const employee = await this.repository.findById(id);
    if (!employee) {
      throw new NotFoundError('Employee not found');
    }
    return employee;
  }

  async getEmployeeByEmail(email: string): Promise<Employee> {
    const employee = await this.repository.findByEmail(email);
    if (!employee) {
      throw new NotFoundError('Employee not found');
    }
    return employee;
  }

  async getEmployeesByManagerId(managerId: string): Promise<Employee[]> {
    return this.repository.findByManagerId(managerId);
  }

  async getEmployeeProfileById(id: string): Promise<EmployeeProfile> {
    const employee = await this.repository.findById(id);
    if (!employee) {
      throw new NotFoundError('Employee not found');
    }
    return toEmployeeProfile(employee);
  }

  async getEmployeeNamesByIds(ids: string[]): Promise<Map<string, string>> {
    const names = new Map<string, string>();
    // Dedupe so a repeated id costs one lookup, not one per occurrence.
    for (const id of new Set(ids)) {
      const employee = await this.repository.findById(id);
      if (employee) {
        names.set(id, toDisplayName(employee));
      }
    }
    return names;
  }

  private validate(input: CreateEmployeeInput): void {
    const requiredStrings: Array<[keyof CreateEmployeeInput, string]> = [
      ['employeeNumber', 'employeeNumber'],
      ['firstName', 'firstName'],
      ['lastName', 'lastName'],
      ['email', 'email'],
      ['department', 'department'],
    ];

    for (const [key, label] of requiredStrings) {
      const value = input[key];
      if (typeof value !== 'string' || value.trim() === '') {
        throw new ValidationError(`Invalid ${label}`);
      }
    }

    if (!Object.values(EmployeeRole).includes(input.role)) {
      throw new ValidationError('Invalid role');
    }

    if (!Object.values(EmploymentStatus).includes(input.employmentStatus)) {
      throw new ValidationError('Invalid employmentStatus');
    }

    if (!(input.hireDate instanceof Date) || Number.isNaN(input.hireDate.getTime())) {
      throw new ValidationError('Invalid hireDate');
    }
  }
}
