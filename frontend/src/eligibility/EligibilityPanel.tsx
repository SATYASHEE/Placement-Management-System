import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import type { EligibilityResult } from '@/eligibility/eligibility.service';
import { Badge, EligibilityBadge, ProgressBar } from '@/shared/components/ui';
import { cn } from '@/utils/cn';

/** Dynamic eligibility report: status badge, fulfilment %, missing items and criteria comparison. */
export function EligibilityPanel({ result, compact = false }: { result: EligibilityResult; compact?: boolean }) {
  const tone = result.fulfilledPercent >= 100 ? 'green' : result.fulfilledPercent >= 60 ? 'amber' : 'red';
  const passed = result.checks.filter((c) => c.passed).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <EligibilityBadge eligible={result.eligible} />
          <span className="text-sm text-slate-500">
            {passed} of {result.checks.length} criteria met
          </span>
        </div>
        <Badge tone={result.profileComplete ? 'green' : 'amber'}>Profile {result.profilePercent}% complete</Badge>
      </div>

      <div>
        <ProgressBar value={result.fulfilledPercent} tone={tone === 'green' ? 'green' : tone === 'amber' ? 'amber' : 'red'} label="Criteria fulfilled" />
      </div>

      {!compact && (
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Criterion</th>
                <th className="px-4 py-2.5 font-semibold">Required</th>
                <th className="px-4 py-2.5 font-semibold">Your value</th>
                <th className="px-4 py-2.5 font-semibold">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {result.checks.map((c) => (
                <tr key={c.key}>
                  <td className="px-4 py-2.5 font-medium text-slate-800">{c.label}</td>
                  <td className="px-4 py-2.5 text-slate-600">{c.required}</td>
                  <td className="px-4 py-2.5 text-slate-600">{c.actual}</td>
                  <td className="px-4 py-2.5">
                    {c.passed ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" /> Met
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-red-600">
                        <XCircle className="h-4 w-4" /> Not met
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {result.reasons.length > 0 && (
        <div className={cn('rounded-xl border p-4', result.eligible ? 'border-emerald-200 bg-emerald-50' : 'border-red-200 bg-red-50')}>
          <p className={cn('mb-2 flex items-center gap-2 text-sm font-semibold', result.eligible ? 'text-emerald-800' : 'text-red-700')}>
            <AlertTriangle className="h-4 w-4" /> Why you can't apply yet
          </p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
            {result.reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      )}

      {result.missing.length > 0 && (
        <div>
          <p className="mb-2 text-sm font-semibold text-slate-800">Missing profile requirements</p>
          <div className="flex flex-wrap gap-2">
            {result.missing.map((m) => (
              <Badge key={m} tone="amber">
                {m}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
