import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

/**
 * The four dashboard charts, isolated so Recharts loads on its own (finding L-07).
 *
 * `AdminDashboard` compiled to 415,405 bytes — the largest asset in the build, larger
 * than the application entry and three times React — because the charting library was
 * imported straight into it. Splitting it out at the bundler level does not work: a
 * `manualChunks` entry in vite.config.ts is hoisted by Rollup to a static import of the
 * entry, so every visitor to the home page pays for charts only administrators see. That
 * was measured: the home graph went from 115,770 to 233,069 gzip bytes. The split has to
 * be a dynamic import from the component, which is this file.
 *
 * These components render the chart body only. The accessible wrapper stays with the
 * dashboard, because that is where the data is described in words for a screen reader —
 * Recharts renders a focusable SVG with no accessible name, and the wrapper is the route
 * to the same information. Keeping it in the shell also means it is present immediately,
 * before this module has loaded.
 */

const TOOLTIP_STYLE = {
  backgroundColor: '#073D55',
  borderRadius: '10px',
  color: '#FFF',
  fontSize: '12px',
} as const;

export interface GroupChartRow {
  groupName: string; Approved: number; Pending: number; Rejected: number; Total: number;
}

export const GroupStatusChart: React.FC<{ data: GroupChartRow[] }> = ({ data }) => (
  <ResponsiveContainer width="100%" height="100%">
    {/* tabIndex -1: the labelled wrapper in the dashboard is the accessible route. */}
    <BarChart tabIndex={-1} data={data} margin={{ top: 10, right: 30, left: 0, bottom: 10 }}>
      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
      <XAxis dataKey="groupName" tick={{ fill: '#073D55', fontSize: 12, fontWeight: 700 }} axisLine={{ stroke: '#CBD5E1' }} />
      <YAxis allowDecimals={false} tick={{ fill: '#778C8E', fontSize: 11 }} axisLine={{ stroke: '#CBD5E1' }} />
      <Tooltip
        contentStyle={{ ...TOOLTIP_STYLE, borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
        itemStyle={{ color: '#E2E8F0' }}
        cursor={{ fill: 'rgba(7, 61, 85, 0.05)' }}
      />
      <Legend wrapperStyle={{ paddingTop: '10px', fontSize: '12px', fontWeight: 600 }} />
      <Bar dataKey="Approved" stackId="a" fill="#10B981" radius={[0, 0, 4, 4]} />
      <Bar dataKey="Pending" stackId="a" fill="#F59E0B" />
      <Bar dataKey="Rejected" stackId="a" fill="#F43F5E" radius={[4, 4, 0, 0]} />
    </BarChart>
  </ResponsiveContainer>
);

export interface StatusSlice { name: string; value: number; color: string }

export const StatusPieChart: React.FC<{ data: StatusSlice[] }> = ({ data }) => (
  <ResponsiveContainer width="100%" height="100%">
    <PieChart tabIndex={-1}>
      <Pie data={data} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={4} dataKey="value">
        {data.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
      </Pie>
      <Tooltip contentStyle={TOOLTIP_STYLE} />
      <Legend verticalAlign="bottom" align="center" iconType="circle"
        wrapperStyle={{ fontSize: '11px', fontWeight: 600, paddingTop: '10px' }} />
    </PieChart>
  </ResponsiveContainer>
);

export const CityChart: React.FC<{ data: Array<{ city: string; count: number }> }> = ({ data }) => (
  <ResponsiveContainer width="100%" height="100%">
    <BarChart tabIndex={-1} layout="vertical" data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
      <XAxis type="number" allowDecimals={false} tick={{ fill: '#778C8E', fontSize: 11 }} />
      <YAxis type="category" dataKey="city" tick={{ fill: '#073D55', fontSize: 11, fontWeight: 700 }} width={80} />
      <Tooltip contentStyle={TOOLTIP_STYLE} />
      <Bar dataKey="count" fill="#3AA5AF" radius={[0, 6, 6, 0]} />
    </BarChart>
  </ResponsiveContainer>
);

export const CohortChart: React.FC<{ data: Array<{ cohort: string; count: number }> }> = ({ data }) => (
  <ResponsiveContainer width="100%" height="100%">
    <BarChart tabIndex={-1} data={data} margin={{ top: 10, right: 30, left: 0, bottom: 10 }}>
      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
      <XAxis dataKey="cohort" tick={{ fill: '#073D55', fontSize: 11, fontWeight: 700 }} />
      <YAxis allowDecimals={false} tick={{ fill: '#778C8E', fontSize: 11 }} />
      <Tooltip contentStyle={TOOLTIP_STYLE} />
      <Bar dataKey="count" fill="#073D55" radius={[6, 6, 0, 0]} />
    </BarChart>
  </ResponsiveContainer>
);
