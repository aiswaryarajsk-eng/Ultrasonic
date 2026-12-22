import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Download, Search } from 'lucide-react';
import type { SensorReading } from '../types/sensor';
import {
  downloadReadingsCsv,
  formatDistance,
  formatISTDate,
  formatISTTime,
} from '../utils/formatters';

interface HistoryTableProps {
  readings: SensorReading[];
  averageCm: number | null;
  channelId: string;
  compact?: boolean;
  onViewAll?: () => void;
}

type FilterMode = 'all' | 'valid' | 'below-avg' | 'above-avg' | 'missing';

export const HistoryTable: React.FC<HistoryTableProps> = ({
  readings,
  averageCm,
  channelId,
  compact = false,
  onViewAll,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [sortDesc, setSortDesc] = useState(true);
  const [page, setPage] = useState(1);

  const pageSize = compact ? 6 : 10;

  const latestEntryId = useMemo(() => {
    if (readings.length === 0) return null;
    return readings.reduce(
      (maxId, r) => (r.entryId > maxId ? r.entryId : maxId),
      readings[0].entryId
    );
  }, [readings]);

  const filteredAndSorted = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    const filtered = readings.filter((r) => {
      if (filterMode === 'valid' && !r.isValid) return false;
      if (filterMode === 'missing' && r.isValid) return false;
      if (
        filterMode === 'below-avg' &&
        (!r.isValid || r.distanceCm === null || averageCm === null || r.distanceCm >= averageCm)
      ) {
        return false;
      }
      if (
        filterMode === 'above-avg' &&
        (!r.isValid || r.distanceCm === null || averageCm === null || r.distanceCm <= averageCm)
      ) {
        return false;
      }

      if (!query) return true;
      const haystack = [
        String(r.entryId),
        formatISTDate(r.createdAt),
        formatISTTime(r.createdAt),
        r.distanceCm !== null ? r.distanceCm.toFixed(2) : '',
        r.isValid ? 'valid data available' : 'missing empty',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });

    return filtered.sort((a, b) => {
      const diff = Date.parse(a.createdAt) - Date.parse(b.createdAt);
      return sortDesc ? -diff : diff;
    });
  }, [readings, searchTerm, filterMode, sortDesc, averageCm]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visibleRows = filteredAndSorted.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const handleFilterChange = (next: FilterMode) => {
    setFilterMode(next);
    setPage(1);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    setPage(1);
  };

  const filters: { id: FilterMode; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'valid', label: 'Valid' },
    { id: 'below-avg', label: 'Below Avg' },
    { id: 'above-avg', label: 'Above Avg' },
    { id: 'missing', label: 'Missing' },
  ];

  return (
    <section className="rounded-xl border border-[#333333] bg-[#151515] p-5 sm:p-6">
      {/* Header row */}
      <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2
            className="font-display text-base font-semibold tracking-wider text-white sm:text-lg"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {compact ? 'RECENT SENSOR READINGS' : 'HISTORICAL DISTANCE DATA'}
          </h2>
          <p className="mt-1 text-xs text-[#A0A0A0]">
            Showing {filteredAndSorted.length} of {readings.length} retrieved records · Timestamps in IST
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {compact && onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="whitespace-nowrap shrink-0 rounded-lg border border-[#333333] bg-[#202020] px-4 py-2 text-xs font-medium text-white transition-colors hover:border-[#FF2020] hover:text-[#FF2020] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF2020]"
            >
              View Full History
            </button>
          )}
          <button
            type="button"
            onClick={() => downloadReadingsCsv(readings, channelId)}
            disabled={readings.length === 0}
            className="glow-red-button inline-flex whitespace-nowrap shrink-0 items-center gap-2 rounded-lg border border-[#FF2020] bg-[#FF2020] px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-[#D91919] disabled:cursor-not-allowed disabled:border-[#333333] disabled:bg-[#202020] disabled:text-[#666666] disabled:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download CSV
          </button>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      {!compact && (
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A0A0A0]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchTerm}
              onChange={handleSearchChange}
              placeholder="Search entry ID, date, or distance…"
              aria-label="Search historical records"
              className="w-full rounded-lg border border-[#333333] bg-[#080808] py-2 pl-9 pr-3 text-xs text-white placeholder-[#707070] transition-colors focus:border-[#FF2020] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-[#2A2A2A] bg-[#080808] p-1">
            {filters.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleFilterChange(item.id)}
                className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  filterMode === item.id
                    ? 'bg-[#FF2020] text-white'
                    : 'text-[#A0A0A0] hover:bg-[#1A1A1A] hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Table wrapper */}
      <div className="overflow-x-auto rounded-lg border border-[#2A2A2A] bg-[#080808]">
        <table className="w-full min-w-[640px] border-collapse text-left">
          <thead>
            <tr className="border-b border-[#333333] bg-[#1A1A1A] text-[11px] font-semibold uppercase tracking-wider text-[#A0A0A0]">
              <th className="px-4 py-3">Entry ID</th>
              <th className="px-4 py-3">Date (IST)</th>
              <th className="px-4 py-3">
                <button
                  type="button"
                  onClick={() => setSortDesc((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-[#A0A0A0] transition-colors hover:text-white focus-visible:outline-none focus-visible:text-[#FF2020]"
                >
                  <span>Time (IST)</span>
                  {sortDesc ? (
                    <ArrowDown className="h-3.5 w-3.5 text-[#FF2020]" aria-hidden="true" />
                  ) : (
                    <ArrowUp className="h-3.5 w-3.5 text-[#FF2020]" aria-hidden="true" />
                  )}
                </button>
              </th>
              <th className="px-4 py-3 text-right">Distance (cm)</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#222222] text-sm">
            {visibleRows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-xs text-[#A0A0A0]">
                  {readings.length === 0
                    ? 'No ThingSpeak readings available yet.'
                    : 'No records match your current search or filter.'}
                </td>
              </tr>
            ) : (
              visibleRows.map((row) => {
                const isLatest = row.entryId === latestEntryId;
                return (
                  <tr
                    key={row.entryId}
                    className={`transition-colors ${
                      isLatest
                        ? 'bg-[#FF2020]/[0.09] hover:bg-[#FF2020]/[0.14]'
                        : 'hover:bg-[#151515]'
                    }`}
                  >
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-white">
                      #{row.entryId}
                      {isLatest && (
                        <span className="ml-2 font-sans text-[11px] font-medium text-[#FF2020]">
                          Latest
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-[#D4D4D4]">
                      {formatISTDate(row.createdAt)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-[#D4D4D4]">
                      {formatISTTime(row.createdAt)}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-mono text-sm font-semibold tabular-nums ${
                        isLatest && row.isValid
                          ? 'text-[#FF2020]'
                          : row.isValid
                          ? 'text-white'
                          : 'text-[#666666]'
                      }`}
                    >
                      {row.isValid ? `${formatDistance(row.distanceCm)}` : '--.--'}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] tracking-wide">
                      <span className={row.isValid ? 'text-white' : 'text-[#A0A0A0]'}>
                        {row.isValid ? 'DATA AVAILABLE' : 'WAITING FOR DATA'}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {!compact && totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between gap-4 text-xs text-[#A0A0A0]">
          <span className="font-mono tabular-nums">
            Page {safePage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-[#333333] bg-[#202020] px-3 py-1.5 font-medium text-white transition-colors hover:border-[#FF2020] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-[#333333] bg-[#202020] px-3 py-1.5 font-medium text-white transition-colors hover:border-[#FF2020] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
