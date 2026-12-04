import { applicationRepo, companyRepo, driveRepo, jobRoleRepo } from '@/core/repositories';
import { uid } from '@/core/utils';
import { notificationService } from '@/notifications/notification.service';
import type { Application, Company, JobRole } from '@/models/types';

export type CompanyInput = Omit<Company, 'id' | 'createdAt'> & { id?: string };
export type JobRoleInput = Omit<JobRole, 'id' | 'createdAt'> & { id?: string };

export class CompanyService {
  companies(): Company[] {
    return companyRepo.getAll();
  }

  getCompany(id: string): Company | undefined {
    return companyRepo.getById(id);
  }

  companyName(id: string): string {
    return companyRepo.getById(id)?.name ?? 'Unknown company';
  }

  roles(): JobRole[] {
    return jobRoleRepo.getAll();
  }

  getRole(id: string): JobRole | undefined {
    return jobRoleRepo.getById(id);
  }

  rolesForCompany(companyId: string): JobRole[] {
    return jobRoleRepo.getAll().filter((r) => r.companyId === companyId);
  }

  applicantsOf(roleId: string): Application[] {
    return applicationRepo.getAll().filter((a) => a.jobRoleId === roleId);
  }

  saveCompany(data: CompanyInput): Company {
    const existing = data.id ? companyRepo.getById(data.id) : undefined;
    const company: Company = {
      ...data,
      id: data.id ?? uid('co'),
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
    companyRepo.upsert(company);
    if (!existing) {
      notificationService.push({
        type: 'company',
        title: `New company registered: ${company.name}`,
        message: `${company.name} (${company.industry}) has been added to the campus recruitment list.`,
        audience: 'all',
      });
      notificationService.push({
        type: 'company',
        title: `New company registered: ${company.name}`,
        message: `${company.name} was added by the placement cell.`,
        audience: 'admin',
      });
    }
    return company;
  }

  /** Cascades to job roles, applications and drives of the company. */
  deleteCompany(id: string): void {
    applicationRepo.saveAll(applicationRepo.getAll().filter((a) => a.companyId !== id));
    driveRepo.saveAll(driveRepo.getAll().filter((d) => d.companyId !== id));
    jobRoleRepo.saveAll(jobRoleRepo.getAll().filter((r) => r.companyId !== id));
    companyRepo.remove(id);
  }

  saveRole(data: JobRoleInput): JobRole {
    const existing = data.id ? jobRoleRepo.getById(data.id) : undefined;
    const role: JobRole = {
      ...data,
      id: data.id ?? uid('role'),
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
    jobRoleRepo.upsert(role);

    const company = this.companyName(role.companyId);
    if (!existing) {
      notificationService.push({
        type: 'company',
        title: `New job role: ${role.title}`,
        message: `${company} is hiring ${role.openings} candidate(s) at ${role.packageLpa} LPA.`,
        audience: 'all',
      });
    } else if (JSON.stringify(existing.criteria) !== JSON.stringify(role.criteria)) {
      notificationService.push({
        type: 'eligibility',
        title: `Eligibility updated: ${role.title}`,
        message: `${company} revised the eligibility criteria. Check your eligibility status.`,
        audience: 'all',
      });
    }
    return role;
  }

  deleteRole(id: string): void {
    applicationRepo.saveAll(applicationRepo.getAll().filter((a) => a.jobRoleId !== id));
    driveRepo.saveAll(driveRepo.getAll().filter((d) => d.jobRoleId !== id));
    jobRoleRepo.remove(id);
  }
}

export const companyService = new CompanyService();
