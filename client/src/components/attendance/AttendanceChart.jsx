import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatDay, formatPercent, formatShortDay } from '@/utils/format'

const AXIS_TICK = { fill: 'var(--color-muted)', fontSize: 12 }

export default function AttendanceChart({ history }) {
  const chronological = history.toReversed()
  const totalEmployees = Math.max(...history.map((entry) => entry.total))

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart
        data={chronological}
        margin={{ top: 8, right: 0, bottom: 0, left: 0 }}
        title="Employees present on each working day"
      >
        <CartesianGrid vertical={false} stroke="var(--color-line)" />
        <XAxis
          dataKey="day"
          tickFormatter={formatShortDay}
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={{ stroke: 'var(--color-line-strong)' }}
          minTickGap={12}
        />
        <YAxis
          domain={[0, totalEmployees]}
          allowDecimals={false}
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          width={28}
        />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: 'var(--color-raised)' }} />
        <Bar
          dataKey="present"
          fill="var(--color-accent)"
          radius={[4, 4, 0, 0]}
          maxBarSize={24}
          isAnimationActive={false}
        />
      </BarChart>
    </ResponsiveContainer>
  )
}

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const { day, present, total, rate } = payload[0].payload

  return (
    <div className="rounded border border-line-strong bg-canvas px-3 py-2 text-sm">
      <p className="text-xs text-muted">{formatDay(day)}</p>
      <p className="mt-0.5">
        {present} of {total} present ({formatPercent(rate)})
      </p>
    </div>
  )
}
