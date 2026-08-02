import React, { useState, useEffect } from 'react';
import { ShieldX, Search, Phone, CreditCard, Globe, Copy, Check, ArrowRight, AlertTriangle, Filter, ExternalLink, FileSpreadsheet } from 'lucide-react';
import { BlacklistItem, BlacklistCategory } from '../types';
import { VerificationBadgeTag } from './VerificationBadgeTag';

interface BlacklistSectionProps {
  onGoToCheck: (phone: string) => void;
  onGoToReport: (phone: string) => void;
}

export const BlacklistSection: React.FC<BlacklistSectionProps> = ({ onGoToCheck, onGoToReport }) => {
  const [items, setItems] = useState<BlacklistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<BlacklistCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchBlacklist = async () => {
    setLoading(true);
    try {
      const url = new URL('/api/blacklist', window.location.origin);
      if (activeCategory !== 'all') {
        url.searchParams.set('type', activeCategory);
      }
      if (searchQuery.trim()) {
        url.searchParams.set('search', searchQuery.trim());
      }

      const res = await fetch(url.toString());
      if (res.ok) {
        const data = await res.json();
        setItems(data.blacklist || []);
      }
    } catch (err) {
      console.error('Lỗi khi tải danh sách đen:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBlacklist();
  }, [activeCategory, searchQuery]);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const exportToGoogleSheets = () => {
    if (items.length === 0) return;

    const headers = ['Mã ID', 'Loại', 'Đối tượng (SĐT/STK/Link)', 'Ngân hàng/Chủ TK', 'Tên tiêu đề', 'Hình thức lừa đảo', 'Mức độ', 'Số lượt báo cáo', 'Khu vực', 'Ghi chú'];
    const rows = items.map(item => [
      item.id,
      item.type === 'phone' ? 'Số điện thoại' : item.type === 'bank_account' ? 'STK Ngân hàng' : 'Link độc hại',
      `"${item.identifier}"`,
      `"${(item.bank_name || '') + (item.account_owner ? ` - ${item.account_owner}` : '')}"`,
      `"${item.title.replace(/"/g, '""')}"`,
      `"${item.scam_type}"`,
      item.risk_level === 'critical' ? 'Rất khẩn cấp' : 'Nguy cơ cao',
      item.report_count,
      `"${item.region || 'Toàn quốc'}"`,
      `"${(item.notes || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Blacklist_Directory_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    // If user is strictly filtering by phone category, sanitize non-digit characters
    if (activeCategory === 'phone') {
      setSearchQuery(val.replace(/\D/g, ''));
    } else {
      setSearchQuery(val);
    }
  };

  const getTypeIcon = (type: BlacklistCategory) => {
    switch (type) {
      case 'phone':
        return <Phone className="w-4 h-4 text-emerald-400" />;
      case 'bank_account':
        return <CreditCard className="w-4 h-4 text-amber-400" />;
      case 'phishing_link':
        return <Globe className="w-4 h-4 text-rose-400" />;
    }
  };

  const getTypeLabel = (type: BlacklistCategory) => {
    switch (type) {
      case 'phone':
        return 'Số Điện Thoại';
      case 'bank_account':
        return 'STK Ngân Hàng';
      case 'phishing_link':
        return 'Đường Link Độc Hại';
    }
  };

  return (
    <div id="blacklist-section-container" className="space-y-6">
      {/* Header Banner */}
      <div id="blacklist-header-card" className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400">
              <ShieldX className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                Danh Bạ Tra Cứu Danh Sách Đen (Blacklist Directory)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Cơ sở dữ liệu tập trung lưu trữ toàn bộ các SĐT, STK Ngân hàng và Đường link đã xác thực hành vi lừa đảo.
              </p>
            </div>
          </div>

          <button
            id="export-blacklist-sheets-btn"
            onClick={exportToGoogleSheets}
            className="px-3.5 py-2 bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-500/40 text-emerald-300 font-semibold text-xs rounded-xl transition-all flex items-center gap-2 shadow-sm"
            title="Tải tệp CSV tương thích mở trực tiếp bằng Google Sheets / Excel"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
            <span>Xuất Google Sheets (CSV)</span>
          </button>
        </div>

        {/* Filter Controls & Search */}
        <div className="mt-6 flex flex-col sm:flex-row gap-3 items-center justify-between">
          {/* Category Tabs */}
          <div id="blacklist-category-tabs" className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-smooth overscroll-x-contain w-full sm:w-auto pb-1 sm:pb-0">
            {[
              { id: 'all', label: 'Tất cả' },
              { id: 'phone', label: 'Số điện thoại', icon: Phone },
              { id: 'bank_account', label: 'STK Ngân hàng', icon: CreditCard },
              { id: 'phishing_link', label: 'Link độc hại', icon: Globe },
            ].map((cat) => (
              <button
                key={cat.id}
                id={`blacklist-tab-${cat.id}`}
                onClick={() => {
                  setActiveCategory(cat.id as any);
                  // Clear non-digits if switching to phone search
                  if (cat.id === 'phone') {
                    setSearchQuery((prev) => prev.replace(/\D/g, ''));
                  }
                }}
                className={`text-xs px-3.5 py-2 rounded-xl font-semibold border transition-all whitespace-nowrap flex items-center gap-1.5 ${
                  activeCategory === cat.id
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-sm'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                {cat.icon && <cat.icon className="w-3.5 h-3.5" />}
                {cat.label}
              </button>
            ))}
          </div>

          {/* Search Field */}
          <div className="relative w-full sm:w-72">
            <input
              id="blacklist-search-input"
              type="text"
              inputMode={activeCategory === 'phone' ? 'numeric' : 'text'}
              pattern={activeCategory === 'phone' ? '[0-9]*' : undefined}
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder={
                activeCategory === 'phone'
                  ? 'Tìm theo số (chỉ nhập số)...'
                  : 'Tìm SĐT, STK, Tên ngân hàng, Link...'
              }
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-950 text-white placeholder-slate-500 border border-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          </div>
        </div>
      </div>

      {/* Directory Grid */}
      {loading ? (
        <div id="blacklist-loading-state" className="text-center py-12 bg-slate-900/40 rounded-2xl border border-slate-800">
          <div className="w-8 h-8 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-slate-400">Đang truy xuất danh sách đen...</p>
        </div>
      ) : items.length === 0 ? (
        <div id="blacklist-empty-state" className="text-center py-12 bg-slate-900/40 rounded-2xl border border-slate-800 text-slate-400">
          <ShieldX className="w-10 h-10 text-slate-600 mx-auto mb-2 opacity-60" />
          <h3 className="text-sm font-semibold text-slate-300">Không tìm thấy kết quả danh sách đen trùng khớp</h3>
          <p className="text-xs text-slate-500 mt-1">
            Thử thay đổi từ khoá tìm kiếm hoặc chuyển tab danh mục khác.
          </p>
        </div>
      ) : (
        <div id="blacklist-items-grid" className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item) => (
            <div
              key={item.id}
              id={`blacklist-card-${item.id}`}
              className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 shadow-sm transition-all flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                {/* Header Badge */}
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800">
                    {getTypeIcon(item.type)}
                    <span className="text-xs font-semibold text-slate-200">{getTypeLabel(item.type)}</span>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <VerificationBadgeTag badge={item.verification_badge} variant="compact" />
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-950/80 text-rose-300 border border-rose-800/80">
                      {item.risk_level === 'critical' ? 'Rất khẩn cấp' : 'Nguy cơ cao'}
                    </span>
                  </div>
                </div>

                {/* Identifier Value */}
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/80 flex items-center justify-between gap-2">
                  <div className="overflow-hidden">
                    <div className="text-[10px] text-slate-500 uppercase font-semibold">Đối tượng blacklist</div>
                    <div className="text-sm font-mono font-bold text-rose-300 truncate">
                      {item.identifier}
                    </div>
                    {item.bank_name && (
                      <div className="text-xs text-slate-400 font-medium">
                        {item.bank_name} {item.account_owner ? `- ${item.account_owner}` : ''}
                      </div>
                    )}
                  </div>

                  <button
                    id={`copy-blacklist-identifier-${item.id}`}
                    onClick={() => handleCopy(item.id, item.identifier)}
                    className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700 transition-colors shrink-0"
                    title="Sao chép"
                  >
                    {copiedId === item.id ? (
                      <Check className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {/* Info & Notes */}
                <div>
                  <h4 className="text-sm font-bold text-white mb-1">{item.title}</h4>
                  <div className="inline-block px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-950/60 text-emerald-300 border border-emerald-800/50 mb-2">
                    {item.scam_type}
                  </div>
                  {item.notes && (
                    <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/50 p-3 rounded-xl border border-slate-800/60">
                      {item.notes}
                    </p>
                  )}
                </div>
              </div>

              {/* Action Buttons Footer */}
              <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500">
                  Khu vực: {item.region || 'Toàn quốc'}
                </span>

                <div className="flex items-center gap-2">
                  {item.type === 'phone' ? (
                    <button
                      id={`check-risk-blacklist-${item.id}`}
                      onClick={() => onGoToCheck(item.identifier)}
                      className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs rounded-xl transition-all flex items-center gap-1 shadow-sm"
                    >
                      Tra cứu SĐT này <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      id={`report-blacklist-${item.id}`}
                      onClick={() => onGoToReport(item.identifier)}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-xl transition-colors flex items-center gap-1"
                    >
                      Gửi báo cáo liên quan <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
