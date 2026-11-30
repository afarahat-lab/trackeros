import { Employee, CreateEmployeeInput } from './employee.model';
import { EmployeeProfile } from '../../shared/types';

export interface IEmployeeService {
  createEmployee(input: CreateEmployeeInput): Promise<Employee>;
  getEmployeeById(id: string): Promise<Employee>;
  getEmployeeByEmail(email: string): Promise<Employee>;
  getEmployeesByManagerId(managerId: string): Promise<Employee[]>;
  getEmployeeProfileById(id: string): Promise<EmployeeProfile>;
  /**
   * Batch lookup of the display name (`firstName + ' ' + lastName`) for each
   * id, resolved in a single call so a caller never fetches per id. The result
   * is keyed by employee id, so a caller attaches names with `get(row.id)`.
   *
   * The naming policy is owned HERE, by the employee module — callers receive
   * only the derived name (GP-004: never `passwordHash` or any other field).
   *
   * Read-only and side-effect free, with no RBAC of its own (callers are
   * authorized by their own endpoint's middleware). An empty input yields an
   * empty map, and an id that does not resolve is simply absent from the result
   * rather than throwing; a repository failure propagates unchanged (GP-006).
   */
  getEmployeeNamesByIds(ids: string[]): Promise<Map<string, string>>;
}
