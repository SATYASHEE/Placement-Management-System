import { driveRepo, jobRoleRepo } from '@/core/repositories';
import { formatDateTime, uid } from '@/core/utils';
import { notificationService } from '@/notifications/notification.service';
import type { DriveRound, PlacementDrive, RoundType } from '@/models/types';

export interface DriveInput {
  companyId: string;
  jobRoleId: string;
  driveDate: string;
  venue: string;
}

/** Maps a free-text round name to a round type. */
export function inferRoundType(name: string): RoundType {
  if (/aptitude|assessment|cognitive|online test|screen/i.test(name)) return 'Aptitude';
  if (/coding/i.test(name)) return 'Coding';
  if (/case|group/i.test(name)) return 'Group Discussion';
  if (/hr/i.test(name)) return 'HR';
  if (/interview/i.test(name) && !/technical/i.test(name)) return 'Interview';
  return 'Technical';
}

/** Manages placement drives and their recruitment rounds. */
export class PlacementService {
  drives(): PlacementDrive[] {
    return driveRepo.getAll().slice().sort((a, b) => a.driveDate.localeCompare(b.driveDate));
  }

  getDrive(id: string): PlacementDrive | undefined {
    return driveRepo.getById(id);
  }

  createDrive(input: DriveInput): PlacementDrive {
    const role = jobRoleRepo.getById(input.jobRoleId);
    if (!role) throw new Error('Select a valid job role.');
    if (!input.driveDate) throw new Error('Drive date is required.');

    const steps = role.selectionProcess.length ? role.selectionProcess : ['Technical Interview', 'HR Interview'];
    const drive: PlacementDrive = {
      id: uid('drv'),
      companyId: input.companyId,
      jobRoleId: input.jobRoleId,
      driveDate: input.driveDate,
      venue: input.venue.trim() || 'Main Auditorium',
      status: 'Upcoming',
      rounds: steps.map((name) => ({
        id: uid('rnd'),
        name,
        type: inferRoundType(name),
        date: input.driveDate,
        status: 'Pending' as const,
      })),
      createdAt: new Date().toISOString(),
    };
    driveRepo.upsert(drive);
    notificationService.push({
      type: 'drive',
      title: `New placement drive: ${role.title}`,
      message: `${formatDateTime(drive.driveDate)} at ${drive.venue}. Check eligibility before applying.`,
      audience: 'all',
    });
    return drive;
  }

  update(id: string, patch: Partial<Pick<PlacementDrive, 'status' | 'venue' | 'driveDate'>>): PlacementDrive {
    const drive = driveRepo.getById(id);
    if (!drive) throw new Error('Drive not found.');
    return driveRepo.upsert({ ...drive, ...patch });
  }

  deleteDrive(id: string): void {
    driveRepo.remove(id);
  }

  addRound(driveId: string, name: string, type: RoundType, date: string): PlacementDrive {
    const drive = driveRepo.getById(driveId);
    if (!drive) throw new Error('Drive not found.');
    if (!name.trim()) throw new Error('Round name is required.');
    const round: DriveRound = { id: uid('rnd'), name: name.trim(), type, date: date || drive.driveDate, status: 'Pending' };
    return driveRepo.upsert({ ...drive, rounds: [...drive.rounds, round] });
  }

  toggleRound(driveId: string, roundId: string): PlacementDrive {
    const drive = driveRepo.getById(driveId);
    if (!drive) throw new Error('Drive not found.');
    const rounds = drive.rounds.map((r) =>
      r.id === roundId ? { ...r, status: (r.status === 'Pending' ? 'Completed' : 'Pending') as DriveRound['status'] } : r,
    );
    return driveRepo.upsert({ ...drive, rounds });
  }

  removeRound(driveId: string, roundId: string): PlacementDrive {
    const drive = driveRepo.getById(driveId);
    if (!drive) throw new Error('Drive not found.');
    return driveRepo.upsert({ ...drive, rounds: drive.rounds.filter((r) => r.id !== roundId) });
  }
}

export const placementService = new PlacementService();
