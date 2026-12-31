import {
  Bar,
  BarChart,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Info } from 'lucide-react';
import { useLifeline } from '@/store/LifelineContext';
import { CHART_TOOLTIP_STYLE } from '@/lib/utils';
import { PageHero } from '@/components/LifelinePrimitives';

export function AnalyticsPage() {
  const { state } = useLifeline();
  const missingCaloriesDays = state.weeklyTrends.filter((d) => d.calories === null).length;

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Understand · Step 3"
        lead="Everything is"
        accent="connected."
        description="Deterministic cross-domain trends computed strictly from recorded logs — days you skipped stay blank."
      />

      <div className="p-4 md:p-5 rounded-3xl bg-cyan/[0.07] border border-cyan/25 flex items-start gap-3 text-xs text-[var(--text-secondary)]">
        <Info className="w-4 h-4 text-cyan shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          All charts are computed deterministically from recorded logs. Missing entries remain blank (not zero).{' '}
          {missingCaloriesDays > 0 && (
            <span className="text-[var(--text-primary)] font-medium">
              Currently {missingCaloriesDays} day(s) of nutrition data are missing this week.
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="lifeline-glass p-6">
          <h3 className="font-hero font-bold text-lg">
            Study hours vs <span className="font-editorial text-[1.12em]">sleep</span>
          </h3>
          <p className="text-xs text-[var(--text-muted)] mb-5">Connected weekly view</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={state.weeklyTrends}>
                <XAxis dataKey="day" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Line type="monotone" dataKey="sleepHours" name="Sleep (h)" stroke="#A855F7" strokeWidth={2.5} dot={{ r: 3.5, fill: '#A855F7' }} />
                <Line type="monotone" dataKey="studyHours" name="Study (h)" stroke="#00F0FF" strokeWidth={2.5} dot={{ r: 3.5, fill: '#00F0FF' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lifeline-glass p-6">
          <h3 className="font-hero font-bold text-lg">
            Study vs <span className="font-editorial text-[1.12em]">gaming</span>
          </h3>
          <p className="text-xs text-[var(--text-muted)] mb-5">Weekly balance in hours</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={state.weeklyTrends}>
                <XAxis dataKey="day" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                <Bar dataKey="studyHours" name="Study (h)" fill="#00F0FF" radius={[8, 8, 0, 0]} />
                <Bar dataKey="gamingHours" name="Gaming (h)" fill="#FBBF24" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="lifeline-card p-6">
        <h3 className="font-hero font-bold text-lg">
          Mood &amp; energy <span className="font-editorial text-[1.12em]">correlation</span>
        </h3>
        <p className="text-xs text-[var(--text-muted)] mb-5">Self-reported daily scores (1–10)</p>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={state.weeklyTrends}>
              <XAxis dataKey="day" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis domain={[0, 10]} stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Line type="monotone" dataKey="mood" name="Mood" stroke="#34D399" strokeWidth={2.5} dot={{ r: 3.5, fill: '#34D399' }} />
              <Line type="monotone" dataKey="energy" name="Energy" stroke="#00F0FF" strokeWidth={2.5} dot={{ r: 3.5, fill: '#00F0FF' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
