import { Check, X } from 'lucide-react';
import type { Application } from '@/models/types';
import { formatDateTime } from '@/core/utils';
import { cn } from '@/utils/cn';

const STAGES = [
  'Applied',
  'Resume Shortlisted',
  'Assignment Pending',
  'Assignment Submitted',
  'Test Scheduled',
  'Test Completed',
  'Interview Scheduled',
  'Selected',
] as const;

/** Vertical placement journey: marks completed, current and upcoming stages. */
export function ApplicationTimeline({ application }: { application: Application }) {
  const rejected = application.status === 'Rejected';
  const current = rejected
    ? application.history.filter((h) => h.status !== 'Rejected').at(-1)?.status
    : application.status;
  const currentIdx = current ? STAGES.indexOf(current as (typeof STAGES)[number]) : 0;

  return (
    <ol className="relative space-y-0">
      {STAGES.map((stage, idx) => {
        const event = [...application.history].reverse().find((h) => h.status === stage);
        const done = idx < currentIdx || (idx === currentIdx && !rejected && stage === 'Selected') || (idx <= currentIdx && !rejected);
        const isCurrent = idx === currentIdx;
        const isRejectedHere = rejected && isCurrent;
        const last = idx === STAGES.length - 1;

        return (
          <li key={stage} className="relative flex gap-4 pb-6 last:pb-0">
            {!last && <span className={cn('absolute left-[15px] top-8 h-[calc(100%-32px)] w-0.5', done && idx < currentIdx ? 'bg-emerald-400' : 'bg-slate-200')} />}
            <span
              className={cn(
                'relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold',
                isRejectedHere && 'border-red-500 bg-red-500 text-white',
                !isRejectedHere && done && 'border-emerald-500 bg-emerald-500 text-white',
                !isRejectedHere && !done && isCurrent && 'border-[#2563eb] bg-white text-[#2563eb] ring-4 ring-blue-100',
                !isRejectedHere && !done && !isCurrent && 'border-slate-300 bg-white text-slate-400',
              )}
            >
              {isRejectedHere ? <X className="h-4 w-4" /> : done ? <Check className="h-4 w-4" /> : idx + 1}
            </span>
            <div className="min-w-0 pt-0.5">
              <p className={cn('text-sm font-semibold', done || isCurrent ? 'text-slate-900' : 'text-slate-400')}>{stage}</p>
              <p className="text-xs text-slate-500">
                {event ? formatDateTime(event.at) : isCurrent ? 'In progress' : 'Upcoming'}
              </p>
              {event?.note && done && <p className="mt-0.5 text-xs text-slate-600">{event.note}</p>}
            </div>
          </li>
        );
      })}
      {rejected && (
        <li className="relative flex gap-4 pt-2">
          <span className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-500 text-white">
            <X className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-semibold text-red-700">Rejected</p>
            <p className="text-xs text-slate-500">{formatDateTime(application.history.at(-1)?.at)}</p>
          </div>
        </li>
      )}
    </ol>
  );
}
