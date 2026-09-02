import React, { useState } from 'react';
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
import { LeaderProfile } from '../types';
import { calculateProfileCompleteness } from '../utils/completeness';
import { LeaderAvatar } from './GhostAvatar';
import { normalizeGroupName, sortGroupNames } from '../utils/groupUtils';
import type { DirectorySummary } from '../utils/profileApi';

interface AdminDashboardProps {
  profiles: LeaderProfile[];
  groups: string[];
  summary: DirectorySummary;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ profiles, groups, summary }) => {
  const [selectedGroupFilter, setSelectedGroupFilter] = useState<string>('All');

  const normalizedGroups = sortGroupNames(Array.from(new Set(groups.map(normalizeGroupName).filter(Boolean))));

  // Per-group figures come from the server, not from the profiles on screen.
  // This chart describes the whole programme, and the tiles beside it always did; when
  // it was computed from the visible page the two disagreed on the same screen.
  const countsFor = (name: string) =>
    summary.groupCounts[name] ?? { pending: 0, approved: 0, rejected: 0, total: 0 };

  const groupChartData = normalizedGroups.map((g) => {
    const counts = countsFor(g);
    return {
      groupName: g,
      Approved: counts.approved,
      Pending: counts.pending,
      Rejected: counts.rejected,
      Total: counts.total,
    };
  });

  // Include an "Unassigned" row if anyone in the programme has no group
  const unassigned = countsFor('Unassigned');
  if (unassigned.total > 0 && !normalizedGroups.includes('Unassigned')) {
    groupChartData.push({
      groupName: 'Unassigned',
      Approved: unassigned.approved,
      Pending: unassigned.pending,
      Rejected: unassigned.rejected,
      Total: unassigned.total,
    });
  }

  // Compute status pie data
  const approvedCount = summary.statusCounts.approved;
  const pendingCount = summary.statusCounts.pending;
  const rejectedCount = summary.statusCounts.rejected;
  const totalProfiles = approvedCount + pendingCount + rejectedCount;

  const statusPieData = [
    { name: 'Approved', value: approvedCount, color: '#10B981' },
    { name: 'Pending Approval', value: pendingCount, color: '#F59E0B' },
    { name: 'Rejected', value: rejectedCount, color: '#F43F5E' },
  ].filter((item) => item.value > 0);

  // Compute city distribution data
  const cityCounts: Record<string, number> = {};
  profiles.forEach((p) => {
    const city = p.city || 'Unknown';
    cityCounts[city] = (cityCounts[city] || 0) + 1;
  });
  const cityChartData = Object.entries(cityCounts)
    .map(([city, count]) => ({ city, count }))
    .sort((a, b) => b.count - a.count);

  // Compute cohort distribution data
  const cohortCounts: Record<string, number> = {};
  profiles.forEach((p) => {
    const cohort = p.cohort || 'Cohort 2024';
    cohortCounts[cohort] = (cohortCounts[cohort] || 0) + 1;
  });
  const cohortChartData = Object.entries(cohortCounts).map(([cohort, count]) => ({
    cohort,
    count,
  }));

  // Filtered view list for detail table below dashboard
  const filteredProfiles =
    selectedGroupFilter === 'All'
      ? profiles
      : selectedGroupFilter === 'Unassigned'
      ? profiles.filter((p) => !normalizeGroupName(p.group))
      : profiles.filter((p) => normalizeGroupName(p.group) === selectedGroupFilter);

  return (
    <div className="space-y-8 animate-fade-in font-['Be_Vietnam_Pro']">
      {/* KPI Top Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-[#073D55]/15 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold text-[#778C8E] tracking-wider block">
              Total Roster Leaders
            </span>
            <p className="text-3xl font-black text-[#073D55] mt-1 font-mono">{totalProfiles}</p>
            <span className="text-[11px] font-semibold text-[#3AA5AF]">Across all cohorts</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[#F4FAFC] border border-[#3AA5AF]/30 flex items-center justify-center text-[#073D55]">
            <span aria-hidden="true" className="material-symbols-outlined text-2xl">group</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-emerald-300 bg-emerald-50/20 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold text-emerald-800 tracking-wider block">
              Approved Leaders
            </span>
            <p className="text-3xl font-black text-emerald-900 mt-1 font-mono">{approvedCount}</p>
            <span className="text-[11px] font-semibold text-emerald-700">
              {totalProfiles > 0 ? Math.round((approvedCount / totalProfiles) * 100) : 0}% of total roster
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700">
            <span aria-hidden="true" className="material-symbols-outlined text-2xl">verified</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-amber-300 bg-amber-50/20 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold text-amber-800 tracking-wider block">
              Pending Applications
            </span>
            <p className="text-3xl font-black text-amber-900 mt-1 font-mono">{pendingCount}</p>
            <span className="text-[11px] font-semibold text-amber-700">Requires review</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700">
            <span aria-hidden="true" className="material-symbols-outlined text-2xl">pending_actions</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#073D55]/15 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold text-[#778C8E] tracking-wider block">
              Active Roster Groups
            </span>
            <p className="text-3xl font-black text-[#073D55] mt-1 font-mono">{groups.length}</p>
            <span className="text-[11px] font-semibold text-[#3AA5AF]">Organized cohorts</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[#F4FAFC] border border-[#3AA5AF]/30 flex items-center justify-center text-[#073D55]">
            <span aria-hidden="true" className="material-symbols-outlined text-2xl">hub</span>
          </div>
        </div>
      </div>

      {/* Main Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Chart 1: Leaders by Group & Status (Stacked Bar Chart) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-[#073D55]/15 p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#073D55]/10">
            <div>
              <h2 className="font-['Cinzel'] font-bold text-lg text-[#073D55] flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF]">bar_chart</span>
                <span>Participants by Group &amp; Status</span>
              </h2>
              <p className="text-xs text-[#778C8E]">
                Every participant in the programme, counted on the server — the same population as the totals above.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-[#778C8E] uppercase">Filter Group:</span>
              <select
                aria-label="Filter the chart and roster by group"
                value={selectedGroupFilter}
                onChange={(e) => setSelectedGroupFilter(e.target.value)}
                className="text-xs font-bold text-[#073D55] bg-[#F4FAFC] border border-[#073D55]/20 rounded-lg px-2.5 py-1 focus:outline-none focus:border-[#3AA5AF]"
              >
                <option value="All">All Groups</option>
                {normalizedGroups.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
                {unassigned.total > 0 && <option value="Unassigned">Unassigned</option>}
              </select>
            </div>
          </div>

          {/* Recharts renders a focusable SVG with no accessible name, so a keyboard user
              lands on an unlabelled graphic. Naming the wrapper and describing the figures
              in words gives a screen reader the same information the chart shows. */}
          <div className="h-72 w-full pt-2" role="img" aria-label={`Participants by group and status. ${groupChartData.map(row => `${row.groupName}: ${row.Total} total, ${row.Approved} approved, ${row.Pending} pending, ${row.Rejected} rejected`).join('. ')}.`}>
            <ResponsiveContainer width="100%" height="100%">
              {/* See the note on tabIndex below: the wrapper is the accessible route. */}
              <BarChart
                tabIndex={-1}
                data={groupChartData}
                margin={{ top: 10, right: 30, left: 0, bottom: 10 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis
                  dataKey="groupName"
                  tick={{ fill: '#073D55', fontSize: 12, fontWeight: 700 }}
                  axisLine={{ stroke: '#CBD5E1' }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#778C8E', fontSize: 11 }}
                  axisLine={{ stroke: '#CBD5E1' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#073D55',
                    borderRadius: '12px',
                    color: '#FFF',
                    fontSize: '12px',
                    border: 'none',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                  }}
                  itemStyle={{ color: '#E2E8F0' }}
                  cursor={{ fill: 'rgba(7, 61, 85, 0.05)' }}
                />
                <Legend
                  wrapperStyle={{ paddingTop: '10px', fontSize: '12px', fontWeight: 600 }}
                />
                <Bar dataKey="Approved" stackId="a" fill="#10B981" radius={[0, 0, 4, 4]} />
                <Bar dataKey="Pending" stackId="a" fill="#F59E0B" />
                <Bar dataKey="Rejected" stackId="a" fill="#F43F5E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Leader Status Overall Breakdown (Pie Chart) */}
        <div className="bg-white rounded-2xl border border-[#073D55]/15 p-6 shadow-sm space-y-4">
          <div className="pb-3 border-b border-[#073D55]/10">
            <h2 className="font-['Cinzel'] font-bold text-lg text-[#073D55] flex items-center gap-2">
              <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF]">pie_chart</span>
              <span>Overall Status Roster</span>
            </h2>
            <p className="text-xs text-[#778C8E]">
              Total ratio of verified vs pending Applications.
            </p>
          </div>

          <div className="h-64 w-full flex items-center justify-center" role="img" aria-label={`Roster by status. ${statusPieData.map(slice => `${slice.name}: ${slice.value}`).join('. ')}.`}>
            {statusPieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart tabIndex={-1}>
                  <Pie
                    data={statusPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {statusPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#073D55',
                      borderRadius: '10px',
                      color: '#FFF',
                      fontSize: '12px',
                    }}
                  />
                  <Legend
                    verticalAlign="bottom"
                    align="center"
                    iconType="circle"
                    wrapperStyle={{ fontSize: '11px', fontWeight: 600, paddingTop: '10px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-xs text-[#778C8E]">No status data available.</p>
            )}
          </div>
        </div>
      </div>

      {/* Secondary Charts Section: City & Cohort Distribution */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Chart 3: City Geographic Roster */}
        <div className="bg-white rounded-2xl border border-[#073D55]/15 p-6 shadow-sm space-y-4">
          <div className="pb-3 border-b border-[#073D55]/10 flex items-center justify-between">
            <div>
              <h2 className="font-['Cinzel'] font-bold text-base text-[#073D55] flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF]">location_city</span>
                <span>Current Page by City</span>
              </h2>
              <p className="text-xs text-[#778C8E]">Geographic representation of registered leaders.</p>
            </div>
            <span className="text-xs font-mono font-bold text-[#3AA5AF] bg-[#F4FAFC] px-2.5 py-1 rounded-lg border border-[#073D55]/10">
              {cityChartData.length} Cities
            </span>
          </div>

          <div className="h-64 w-full pt-2" role="img" aria-label={`Loaded profiles by city. ${cityChartData.map(row => `${row.city}: ${row.count}`).join('. ')}.`}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                tabIndex={-1}
                layout="vertical"
                data={cityChartData}
                margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
                <XAxis type="number" allowDecimals={false} tick={{ fill: '#778C8E', fontSize: 11 }} />
                <YAxis
                  type="category"
                  dataKey="city"
                  tick={{ fill: '#073D55', fontSize: 11, fontWeight: 700 }}
                  width={80}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#073D55',
                    borderRadius: '10px',
                    color: '#FFF',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" fill="#3AA5AF" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 4: Cohort Roster Distribution */}
        <div className="bg-white rounded-2xl border border-[#073D55]/15 p-6 shadow-sm space-y-4">
          <div className="pb-3 border-b border-[#073D55]/10 flex items-center justify-between">
            <div>
              <h2 className="font-['Cinzel'] font-bold text-base text-[#073D55] flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF]">school</span>
                <span>Current Page by Cohort</span>
              </h2>
              <p className="text-xs text-[#778C8E]">Leaders grouped by training program cohorts.</p>
            </div>
            <span className="text-xs font-mono font-bold text-[#073D55] bg-[#F4FAFC] px-2.5 py-1 rounded-lg border border-[#073D55]/10">
              {cohortChartData.length} Cohort{cohortChartData.length !== 1 ? 's' : ''}
            </span>
          </div>

          <div className="h-64 w-full pt-2" role="img" aria-label={`Loaded profiles by cohort. ${cohortChartData.map(row => `${row.cohort}: ${row.count}`).join('. ')}.`}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart tabIndex={-1} data={cohortChartData} margin={{ top: 10, right: 30, left: 0, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis
                  dataKey="cohort"
                  tick={{ fill: '#073D55', fontSize: 11, fontWeight: 700 }}
                />
                <YAxis allowDecimals={false} tick={{ fill: '#778C8E', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#073D55',
                    borderRadius: '10px',
                    color: '#FFF',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" fill="#073D55" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Filtered Group Leaders Roster Table */}
      <div className="bg-white rounded-2xl border border-[#073D55]/15 p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-[#073D55]/10">
          <div>
            <h2 className="font-['Cinzel'] font-bold text-lg text-[#073D55] flex items-center gap-2">
              <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF]">format_list_bulleted</span>
              <span>
                Current Page Detail ({selectedGroupFilter === 'All' ? 'All Groups' : selectedGroupFilter})
              </span>
            </h2>
            <p className="text-xs text-[#778C8E]">
              {/* This table lists the profiles currently loaded, which is one page of the
                  directory rather than the whole programme. Saying "displaying 24" beside
                  a chart reading 900 invited the reader to believe the roster was 24. */}
              Showing {filteredProfiles.length} of {selectedGroupFilter === 'All'
                ? summary.statusCounts.pending + summary.statusCounts.approved + summary.statusCounts.rejected
                : countsFor(selectedGroupFilter).total} leader profile{filteredProfiles.length !== 1 ? 's' : ''}
              {selectedGroupFilter === 'All' ? '' : ` in ${selectedGroupFilter}`}. Use the Leaders tab to search the full roster.
            </p>
          </div>

          <span className="text-xs font-bold font-mono text-[#073D55] bg-[#F4FAFC] px-3 py-1.5 rounded-lg border border-[#073D55]/15">
            Group Filter: {selectedGroupFilter}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-[#073D55] text-white text-[11px] font-bold uppercase tracking-wider">
                <th scope="col" className="p-3 pl-4">Leader Name</th>
                <th scope="col" className="p-3">City</th>
                <th scope="col" className="p-3">Cohort</th>
                <th scope="col" className="p-3">Assigned Group</th>
                <th scope="col" className="p-3">Completeness</th>
                <th scope="col" className="p-3 pr-4">Current Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#073D55]/10 text-xs text-[#073D55]">
              {filteredProfiles.map((p) => {
                const compPct = calculateProfileCompleteness(p);
                return (
                  <tr key={p.id} className="hover:bg-[#F4FAFC] transition-colors">
                    <td className="p-3 pl-4 font-bold flex items-center gap-2">
                      <LeaderAvatar
                        photo={p.photo}
                        gender={p.gender}
                        alt={p.fullName}
                        className="w-7 h-7 rounded-full shrink-0"
                        imgClassName="w-full h-full rounded-full object-cover border border-[#3AA5AF]/40 bg-gradient-to-br from-[#3AA5AF] to-white"
                      />
                      <span>{p.fullName}</span>
                    </td>
                    <td className="p-3 font-semibold">{p.city}</td>
                    <td className="p-3 text-[#778C8E]">{p.cohort || 'Cohort 2024'}</td>
                    <td className="p-3 font-mono font-bold text-[#3AA5AF]">
                      {normalizeGroupName(p.group) || 'Unassigned'}
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 text-[10px] font-extrabold rounded-full border font-mono ${
                          compPct === 100
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : compPct >= 70
                            ? 'bg-[#E6F4F6] text-[#073D55] border-[#3AA5AF]/40'
                            : 'bg-amber-100 text-amber-800 border-amber-300'
                        }`}
                      >
                        {compPct}%
                      </span>
                    </td>
                    <td className="p-3 pr-4">
                      <span
                        className={`px-2.5 py-0.5 text-[10px] font-black uppercase rounded-full inline-block ${
                          p.status === 'Approved'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : p.status === 'Pending Approval'
                            ? 'bg-amber-100 text-amber-800 border border-amber-300'
                            : 'bg-rose-100 text-rose-800 border border-rose-300'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
