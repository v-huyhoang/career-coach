import React, { useState, useMemo } from 'react';
import { AlertTriangle, MapPin, Users, ShieldAlert, CheckCircle, ShieldCheck, Hand, AlertOctagon, TrendingUp, Filter, Search, X, SlidersHorizontal } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { AlertItem, AlertTrendPoint, SeverityLevel } from '../types';
import { VerificationBadgeTag } from './VerificationBadgeTag';

interface AlertsDashboardProps {
  alerts: AlertItem[];
  trends: AlertTrendPoint[];
  selectedRegion: string;
  setSelectedRegion: (region: string) => void;
  onSelectAlert: (alert: AlertItem) => void;
  onUpdateAlert?: (alert: AlertItem) => void;
  loading: boolean;
}

const AlertSkeletonCard: React.FC<{ id?: string }> = ({ id }) => (
  <div
    id={id}
    className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 shadow-sm animate-pulse flex flex-col justify-between h-[210px]"
  >
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="h-5 w-28 bg-slate-800 rounded-full" />
        <div className="h-5 w-16 bg-slate-800 rounded-full" />
      </div>

      <div className="space-y-2 pt-1">
        <div className="h-4 w-3/4 bg-slate-800 rounded-md" />
        <div className="h-3.5 w-full bg-slate-800/60 rounded-md" />
        <div className="h-3.5 w-4/5 bg-slate-800/60 rounded-md" />
      </div>
    </div>

    <div className="pt-4 mt-3 border-t border-slate-800/80 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="h-3.5 w-16 bg-slate-800 rounded-md" />
        <div className="h-3.5 w-20 bg-slate-800 rounded-md" />
      </div>
      <div className="h-3.5 w-14 bg-slate-800 rounded-md" />
    </div>
  </div>
);

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl shadow-xl text-xs space-y-1 font-sans">
        <p className="font-bold text-slate-200 border-b border-slate-800/80 pb-1 mb-1">
          {data.fullDate || label}
        </p>
        <div className="flex items-center justify-between gap-4 text-emerald-400 font-semibold">
          <span>Tổng số lượt báo cáo:</span>
          <span className="font-mono text-sm font-bold">{data.count}</span>
        </div>
        <div className="flex items-center justify-between gap-4 text-rose-400 font-medium">
          <span>Nguy cơ rất khẩn cấp:</span>
          <span className="font-mono text-xs font-bold">{data.criticalCount}</span>
        </div>
      </div>
    );
  }
  return null;
};

export const AlertsDashboard: React.FC<AlertsDashboardProps> = ({
  alerts,
  trends,
  selectedRegion,
  setSelectedRegion,
  onSelectAlert,
  onUpdateAlert,
  loading,
}) => {
  const [userReactions, setUserReactions] = useState<Record<string, 'encountered' | 'near_miss'>>({});
  const [selectedSeverity, setSelectedSeverity] = useState<'all' | SeverityLevel>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const severityCounts = useMemo(() => {
    const counts = { all: alerts.length, critical: 0, high: 0, medium: 0, low: 0 };
    alerts.forEach((item) => {
      if (item.severity && counts[item.severity] !== undefined) {
        counts[item.severity]++;
      }
    });
    return counts;
  }, [alerts]);

  const filteredAlerts = useMemo(() => {
    return alerts.filter((item) => {
      if (selectedSeverity !== 'all' && item.severity !== selectedSeverity) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = item.title?.toLowerCase().includes(q);
        const matchScamType = item.scam_type?.toLowerCase().includes(q);
        const matchDesc = (item.message || item.description || '').toLowerCase().includes(q);
        const matchRegion = (item.region || '').toLowerCase().includes(q);
        if (!matchTitle && !matchScamType && !matchDesc && !matchRegion) {
          return false;
        }
      }
      return true;
    });
  }, [alerts, selectedSeverity, searchQuery]);

  const chartData = useMemo(() => trends.map((point) => {
    const date = new Date(`${point.date}T00:00:00`);
    return {
      date: date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }),
      fullDate: date.toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit' }),
      count: point.count,
      criticalCount: point.critical_count,
    };
  }), [trends]);

  const total7DayReports = useMemo(
    () => chartData.reduce((acc, curr) => acc + curr.count, 0),
    [chartData]
  );

  const peakDay = useMemo(() => {
    return [...chartData].sort((a, b) => b.count - a.count)[0];
  }, [chartData]);

  const handleQuickFeedback = async (
    e: React.MouseEvent,
    alertId: string,
    type: 'encountered' | 'near_miss'
  ) => {
    e.stopPropagation(); // Stop parent click event (which opens details modal)

    setUserReactions((prev) => ({ ...prev, [alertId]: type }));

    try {
      const res = await fetch(`/api/alerts/${alertId}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feedback_type: type }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.alert && onUpdateAlert) {
          onUpdateAlert(data.alert);
        }
      }
    } catch (err) {
      console.error('Failed to submit alert feedback:', err);
    }
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'bg-rose-500/20 text-rose-300 border-rose-500/40';
      case 'high':
        return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
      case 'medium':
        return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40';
      case 'low':
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
      default:
        return 'bg-slate-700 text-slate-300 border-slate-600';
    }
  };

  const getSeverityLabel = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'Rất khẩn cấp';
      case 'high':
        return 'Nguy cơ cao';
      case 'medium':
        return 'Trung bình';
      case 'low':
        return 'Thấp';
      default:
        return severity;
    }
  };

  const regions = ['Tất cả', 'TP.HCM', 'Hà Nội', 'Đà Nẵng', 'Toàn quốc'];

  const severityOptions: { key: 'all' | SeverityLevel; label: string; activeClass: string }[] = [
    { key: 'all', label: 'Tất cả mức độ', activeClass: 'bg-emerald-500 text-slate-950 font-bold border-emerald-400' },
    { key: 'critical', label: 'Critical (Rất khẩn cấp)', activeClass: 'bg-rose-500 text-white font-bold border-rose-400' },
    { key: 'high', label: 'High (Nguy cơ cao)', activeClass: 'bg-amber-500 text-slate-950 font-bold border-amber-400' },
    { key: 'medium', label: 'Medium (Trung bình)', activeClass: 'bg-yellow-500 text-slate-950 font-bold border-yellow-400' },
    { key: 'low', label: 'Low (Mức thấp)', activeClass: 'bg-emerald-600 text-white font-bold border-emerald-400' },
  ];

  const isFilteringActive = selectedSeverity !== 'all' || searchQuery.trim() !== '' || selectedRegion !== '';

  const clearAllFilters = () => {
    setSelectedSeverity('all');
    setSearchQuery('');
    setSelectedRegion('');
  };

  return (
    <div id="alerts-dashboard-container" className="space-y-6">
      {/* Feed Header */}
      <div id="alerts-feed-header" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 p-5 rounded-2xl border border-slate-800 shadow-sm">
        <div>
          <h2 id="alerts-dashboard-title" className="text-xl font-bold text-white flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-amber-400" />
            Cảnh Báo Cụm Lừa Đảo Cộng Đồng
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Danh sách cảnh báo công khai phát hiện tự động từ cụm báo cáo bùng phát. Không lộ thông tin cá nhân.
          </p>
        </div>

        {/* Region Filter */}
        <div id="alerts-region-filters" className="w-full sm:w-44 shrink-0">
          <label htmlFor="alerts-region-select" className="sr-only">Lọc theo khu vực</label>
          <select
            id="alerts-region-select"
            value={selectedRegion}
            onChange={(event) => setSelectedRegion(event.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-medium text-slate-200 outline-none transition-colors focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
          >
            {regions.map((region) => (
              <option key={region} value={region === 'Tất cả' ? '' : region}>
                {region}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Advanced Severity & Search Filter Toolbar */}
      <div id="alerts-advanced-filter-bar" className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Severity Filters */}
          <div className="space-y-1.5 flex-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
              <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-400" />
              <span>Lọc theo Mức độ Nguy cơ (Severity Level):</span>
            </div>

            <div id="severity-filter-pills" className="flex items-center gap-1.5 flex-wrap">
              {severityOptions.map((opt) => {
                const count = severityCounts[opt.key];
                const isActive = selectedSeverity === opt.key;
                return (
                  <button
                    key={opt.key}
                    id={`severity-btn-${opt.key}`}
                    onClick={() => setSelectedSeverity(opt.key)}
                    className={`text-xs px-3 py-1.5 rounded-xl border transition-all flex items-center gap-1.5 ${
                      isActive
                        ? opt.activeClass
                        : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
                    }`}
                  >
                    <span>{opt.label}</span>
                    <span
                      className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-full ${
                        isActive
                          ? 'bg-black/20 text-current'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Search Box */}
          <div className="w-full md:w-64 relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
              <Search className="w-3.5 h-3.5" />
            </div>
            <input
              id="alerts-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm theo kịch bản, từ khóa..."
              className="w-full pl-8 pr-8 py-1.5 bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-500 hover:text-slate-300"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Filter Summary & Clear Button */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-800/60 text-xs text-slate-400">
            <div>
              Hiển thị <span className="text-emerald-400 font-bold font-mono">{filteredAlerts.length}</span> / {alerts.length} cảnh báo
              {selectedSeverity !== 'all' && (
                <span className="ml-1 text-slate-300">
                  (Mức độ: <strong className="text-white">{selectedSeverity.toUpperCase()}</strong>)
                </span>
              )}
              {selectedRegion && (
                <span className="ml-1 text-slate-300">
                  (Khu vực: <strong className="text-white">{selectedRegion}</strong>)
                </span>
              )}
            </div>

            <button
              id="reset-alerts-filters-btn"
              onClick={clearAllFilters}
              disabled={!isFilteringActive}
              className="text-xs text-rose-400 hover:text-rose-300 font-medium flex items-center gap-1 hover:underline disabled:text-slate-600 disabled:no-underline disabled:cursor-not-allowed"
            >
              <X className="w-3.5 h-3.5" /> Đặt lại bộ lọc
            </button>
          </div>
      </div>

      {/* 7-Day Trend Line Chart Section */}
      <div id="alerts-trend-chart-card" className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                Biểu Đồ Xu Hướng Cảnh Báo Lừa Đảo (7 Ngày Gần Đây)
              </h3>
              <p className="text-[11px] text-slate-400">
                Theo dõi biến động và tần suất xuất hiện các đợt bùng phát lừa đảo theo từng ngày
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <div className="bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800">
              <span className="text-slate-400">Tổng 7 ngày: </span>
              <span className="text-emerald-400 font-bold font-mono text-sm">{total7DayReports}</span>
            </div>
            {peakDay && (
              <div className="bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800">
                <span className="text-slate-400">Đỉnh điểm: </span>
                <span className="text-amber-400 font-bold font-mono text-sm">{peakDay.date} ({peakDay.count})</span>
              </div>
            )}
          </div>
        </div>

        <div className="h-56 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis
                dataKey="date"
                stroke="#64748b"
                fontSize={11}
                tickLine={false}
                axisLine={{ stroke: '#334155' }}
              />
              <YAxis
                stroke="#64748b"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <Tooltip content={<CustomTooltip />} />
              <Line
                type="monotone"
                dataKey="count"
                name="Số lượt báo cáo"
                stroke="#10b981"
                strokeWidth={3}
                dot={{ fill: '#059669', r: 4, strokeWidth: 2, stroke: '#10b981' }}
                activeDot={{ r: 7, fill: '#34d399', stroke: '#022c22', strokeWidth: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Alerts Grid / Loading Skeletons */}
      {loading && alerts.length === 0 ? (
        <div id="alerts-skeleton-grid" className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <AlertSkeletonCard key={index} id={`alert-skeleton-card-${index + 1}`} />
          ))}
        </div>
      ) : filteredAlerts.length === 0 ? (
        <div id="alerts-empty-state" className="text-center py-12 bg-slate-900/40 rounded-2xl border border-slate-800 text-slate-400 space-y-3">
          <CheckCircle className="w-10 h-10 text-emerald-400 mx-auto opacity-80" />
          <div>
            <h3 className="text-sm font-semibold text-slate-200">Không tìm thấy cảnh báo phù hợp</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Không có cụm cảnh báo nào trùng khớp với mức độ rủi ro hoặc từ khóa lọc hiện tại.
            </p>
          </div>
          {isFilteringActive && (
            <button
              onClick={clearAllFilters}
              className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl transition-all"
            >
              Xóa bộ lọc
            </button>
          )}
        </div>
      ) : (
        <div id="alerts-items-grid" className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredAlerts.map((item) => (
            <div
              key={item.id}
              id={`alert-card-${item.id}`}
              onClick={() => onSelectAlert(item)}
              className="bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 shadow-sm transition-all cursor-pointer flex flex-col justify-between group"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-emerald-300">
                    {item.scam_type}
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <VerificationBadgeTag badge={item.verification_badge} variant="compact" />
                    <span
                      className={`text-[11px] uppercase font-bold px-2 py-0.5 rounded-full border ${getSeverityBadge(
                        item.severity
                      )}`}
                    >
                      {item.severity}
                    </span>
                  </div>
                </div>

                <h3 className="text-base font-bold text-white group-hover:text-emerald-300 transition-colors line-clamp-2">
                  {item.title}
                </h3>

                <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                  {item.message || item.description}
                </p>
              </div>

              {/* Stats & Community Validation Footer */}
              <div className="pt-4 mt-3 border-t border-slate-800/80 space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1 text-slate-400">
                      <MapPin className="w-3.5 h-3.5 text-slate-500" />
                      {item.region || 'Toàn quốc'}
                    </span>
                    <span className="flex items-center gap-1 text-amber-400/90 font-medium">
                      <Users className="w-3.5 h-3.5" />
                      {item.report_count} báo cáo
                    </span>
                  </div>

                  <span className="flex items-center gap-1 text-emerald-400 text-[11px] font-semibold bg-emerald-950/60 border border-emerald-800/50 px-2 py-0.5 rounded-md">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    {item.validation_score || 95}% Xác thực
                  </span>
                </div>

                {/* Quick Community Feedback Actions */}
                <div className="flex items-center gap-2 pt-1">
                  <button
                    id={`feedback-encountered-btn-${item.id}`}
                    onClick={(e) => handleQuickFeedback(e, item.id, 'encountered')}
                    className={`flex-1 py-1.5 px-2 rounded-xl text-[11px] font-semibold border transition-all flex items-center justify-center gap-1.5 ${
                      userReactions[item.id] === 'encountered'
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/60 shadow-sm'
                        : 'bg-slate-950 hover:bg-slate-800 text-slate-300 border-slate-800'
                    }`}
                  >
                    <Hand className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Tôi đã gặp ({item.encountered_count || 0})</span>
                  </button>

                  <button
                    id={`feedback-nearmiss-btn-${item.id}`}
                    onClick={(e) => handleQuickFeedback(e, item.id, 'near_miss')}
                    className={`flex-1 py-1.5 px-2 rounded-xl text-[11px] font-semibold border transition-all flex items-center justify-center gap-1.5 ${
                      userReactions[item.id] === 'near_miss'
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/60 shadow-sm'
                        : 'bg-slate-950 hover:bg-slate-800 text-slate-300 border-slate-800'
                    }`}
                  >
                    <AlertOctagon className="w-3.5 h-3.5 text-amber-400" />
                    <span>Suýt bị lừa ({item.near_miss_count || 0})</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
