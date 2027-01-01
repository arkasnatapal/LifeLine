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
import { PageHero } from '@/components/VibeHero';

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

      {missingCaloriesDays > 0 && (
        <p className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <Info className="w-4 h-4 text-cyan" /> {missingCaloriesDays} day(s) of nutrition data are missing this week.
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="lifeline-glass p-6">
          <h3 className="font-hero font-bold text-lg">
            Study hours vs <span className="font-editorial text-[1.12em]">sleep</span>
          </h3>
          <p className="text-xs text-[var(--text-muted)] mb-5">Connected weekly view</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={state.weeklyTrends}>
                <XAxis dataKey="day" stroke="var(--chart-axis)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--chart-axis)" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Line type="monotone" dataKey="sleepHours" name="Sleep (h)" stroke="rgb(var(--accent-sky))" strokeWidth={2.5} dot={{ r: 3.5, fill: 'rgb(var(--accent-sky))' }} />
                <Line type="monotone" dataKey="studyHours" name="Study (h)" stroke="rgb(var(--accent-cyan))" strokeWidth={2.5} dot={{ r: 3.5, fill: 'rgb(var(--accent-cyan))' }} />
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
                <XAxis dataKey="day" stroke="var(--chart-axis)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--chart-axis)" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} cursor={{ fill: 'var(--chart-cursor)' }} />
                <Bar dataKey="studyHours" name="Study (h)" fill="rgb(var(--accent-cyan))" radius={[8, 8, 0, 0]} />
                <Bar dataKey="gamingHours" name="Gaming (h)" fill="rgb(var(--accent-slate))" radius={[8, 8, 0, 0]} />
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
              <XAxis dataKey="day" stroke="var(--chart-axis)" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis domain={[0, 10]} stroke="var(--chart-axis)" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Line type="monotone" dataKey="mood" name="Mood" stroke="rgb(var(--accent-teal))" strokeWidth={2.5} dot={{ r: 3.5, fill: 'rgb(var(--accent-teal))' }} />
              <Line type="monotone" dataKey="energy" name="Energy" stroke="rgb(var(--accent-cyan))" strokeWidth={2.5} dot={{ r: 3.5, fill: 'rgb(var(--accent-cyan))' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
