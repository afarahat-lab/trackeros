import { Employee, CreateEmployeeInput } from './employee.model';
import { EmployeeProfile } from '../../shared/types';

export interface IEmployeeService {
  createEmployee(input: CreateEmployeeInput): Promise<Employee>;
  getEmployeeById(id: string): Promise<Employee>;
  getEmployeeByEmail(email: string): Promise<Employee>;
  getEmployeesByManagerId(managerId: string): Promise<Employee[]>;
  getEmployeeProfileById(id: string): Promise<EmployeeProfile>;
  /**
   * Resolves the display name (`firstName + ' ' + lastName`) for each id. The
   * naming policy is owned HERE, by the employee module — callers receive only
   * the derived name (GP-004: never `passwordHash` or any other field).
   *
   * Read-only and side-effect free. An empty input yields an empty map, and an
   * id that does not resolve is simply absent from the result rather than
   * aborting the lookup for the remaining ids.
   */
  getEmployeeNamesByIds(ids: string[]): Promise<Map<string, string>>;
}
