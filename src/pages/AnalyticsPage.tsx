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

export function AnalyticsPage() {
  const { state } = useLifeline();
  const missingCaloriesDays = state.weeklyTrends.filter((d) => d.calories === null).length;

  return (
    <div className="space-y-6">
      <div className="p-4 rounded-2xl bg-cyan/[0.06] border border-cyan/20 flex items-start gap-3 text-xs text-[var(--text-secondary)]">
        <Info className="w-4 h-4 text-cyan shrink-0 mt-0.5" />
        <div>
          All charts are computed deterministically from recorded logs. Missing entries remain blank (not zero).{' '}
          {missingCaloriesDays > 0 && (
            <span className="text-[var(--text-primary)]">
              Currently {missingCaloriesDays} day(s) of nutrition data are missing this week.
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="lifeline-card p-5">
          <h3 className="font-display font-semibold text-base">Study Hours vs Sleep Duration</h3>
          <p className="text-xs text-[var(--text-muted)] mb-4">Connected weekly view</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={state.weeklyTrends}>
                <XAxis dataKey="day" stroke="#647082" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#647082" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#151B26', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 12, fontSize: 12 }} />
                <Line type="monotone" dataKey="sleepHours" name="Sleep (h)" stroke="#9B8CFF" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="studyHours" name="Study (h)" stroke="#70E7F5" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lifeline-card p-5">
          <h3 className="font-display font-semibold text-base">Study vs Gaming Time</h3>
          <p className="text-xs text-[var(--text-muted)] mb-4">Weekly balance in hours</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={state.weeklyTrends}>
                <XAxis dataKey="day" stroke="#647082" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#647082" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#151B26', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 12, fontSize: 12 }} />
                <Bar dataKey="studyHours" name="Study (h)" fill="#70E7F5" radius={[6, 6, 0, 0]} />
                <Bar dataKey="gamingHours" name="Gaming (h)" fill="#E9B875" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="lifeline-card p-5">
        <h3 className="font-display font-semibold text-base">Mood &amp; Energy Correlation</h3>
        <p className="text-xs text-[var(--text-muted)] mb-4">Self-reported daily scores (1–10)</p>
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={state.weeklyTrends}>
              <XAxis dataKey="day" stroke="#647082" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis domain={[0, 10]} stroke="#647082" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ backgroundColor: '#151B26', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 12, fontSize: 12 }} />
              <Line type="monotone" dataKey="mood" name="Mood" stroke="#8FE0B2" strokeWidth={2.5} />
              <Line type="monotone" dataKey="energy" name="Energy" stroke="#70E7F5" strokeWidth={2.5} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
