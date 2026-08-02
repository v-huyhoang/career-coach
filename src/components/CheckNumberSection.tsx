import React, { useState } from 'react';
import { Search, ShieldCheck, AlertOctagon, HelpCircle, ArrowRight, Lock, Shield, AlertTriangle } from 'lucide-react';
import { CheckNumberResponse } from '../types';
import { VerificationBadgeTag } from './VerificationBadgeTag';

interface CheckNumberSectionProps {
  initialPhone?: string;
  onGoToReport: (phone: string) => void;
}

export const CheckNumberSection: React.FC<CheckNumberSectionProps> = ({
  initialPhone = '',
  onGoToReport,
}) => {
  const [phone, setPhone] = useState(initialPhone);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CheckNumberResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch('/api/check-number', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phone.trim() }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || 'Có lỗi xảy ra khi tra cứu');
      }
      setResult(data);
    } catch (err: any) {
      setError(err.message || 'Không thể tra cứu số điện thoại lúc này.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-2xl p-6 sm:p-8 shadow-md border border-slate-700/60">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 mb-3">
            <Lock className="w-3.5 h-3.5" />
            Tra cứu riêng tư & Bảo mật
          </span>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white mb-2">
            Kiểm tra mức độ rủi ro số điện thoại
          </h2>
          <p className="text-slate-300 text-sm leading-relaxed mb-6">
            Nhập số điện thoại nghi ngờ từ tin nhắn hoặc cuộc gọi lạ để kiểm tra ngay từ cơ sở dữ liệu cảnh báo báo cáo cộng đồng.
          </p>

          <form onSubmit={handleCheck} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <input
                id="check-phone-number-input"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                placeholder="Ví dụ: 0909000001 (chỉ nhập số)"
                className="w-full pl-11 pr-4 py-3.5 rounded-xl bg-slate-950 text-white placeholder-slate-500 border border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-base font-medium"
                required
              />
              <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3.5 bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-slate-950 font-bold rounded-xl shadow-lg transition-colors flex items-center justify-center gap-2 text-base disabled:opacity-60"
            >
              {loading ? (
                <>
                  <span className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                  Đang kiểm tra...
                </>
              ) : (
                'Kiểm tra ngay'
              )}
            </button>
          </form>

          {error && (
            <p className="mt-3 text-sm text-red-400 bg-red-950/50 border border-red-800/50 rounded-lg p-2.5">
              {error}
            </p>
          )}
        </div>
      </div>

      {/* Result Card */}
      {result && (
        <div
          className={`rounded-2xl p-6 border shadow-sm transition-all animate-fadeIn ${
            result.risk_level === 'high' || result.risk_level === 'critical'
              ? 'bg-rose-950/30 border-rose-800/60 text-rose-100'
              : result.risk_level === 'medium' || result.risk_level === 'low'
              ? 'bg-amber-950/30 border-amber-800/60 text-amber-100'
              : 'bg-emerald-950/20 border-emerald-800/50 text-emerald-100'
          }`}
        >
          <div className="flex items-start gap-4">
            <div
              className={`p-3 rounded-xl border ${
                result.risk_level === 'high' || result.risk_level === 'critical'
                  ? 'bg-rose-500/20 border-rose-500/30 text-rose-400'
                  : result.risk_level === 'medium' || result.risk_level === 'low'
                  ? 'bg-amber-500/20 border-amber-500/30 text-amber-400'
                  : 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400'
              }`}
            >
              {result.risk_level === 'high' || result.risk_level === 'critical' ? (
                <AlertOctagon className="w-8 h-8" />
              ) : result.risk_level === 'medium' || result.risk_level === 'low' ? (
                <AlertOctagon className="w-8 h-8" />
              ) : (
                <ShieldCheck className="w-8 h-8" />
              )}
            </div>

            <div className="flex-1 space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-xs uppercase font-bold tracking-wider opacity-80">
                  Mức độ rủi ro: {result.risk_level.toUpperCase()}
                </span>
                <VerificationBadgeTag badge={result.verification_badge} variant="compact" />
              </div>

              <h3 className="text-lg font-bold text-white">
                {result.risk_level === 'unknown'
                  ? 'Chưa có báo cáo nguy hiểm nào'
                  : `Phát hiện dấu hiệu rủi ro: ${result.scam_type || 'Khả nghi'}`}
              </h3>

              <p className="text-sm leading-relaxed text-slate-200">{result.message}</p>

              {/* Dynamic Trust Score & Risk Index Card */}
              {result.trust_score !== undefined && (
                <div id="trust-score-breakdown-card" className="mt-3 bg-slate-950/80 rounded-xl p-4 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold font-mono text-base border shadow-sm ${
                          result.trust_score >= 70
                            ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                            : result.trust_score >= 40
                            ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                            : 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                        }`}
                      >
                        {result.trust_score}
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                          Chỉ Số Tin Cậy (Trust Score): {result.trust_score}/100
                        </h4>
                        <p className="text-[11px] text-slate-400">
                          {result.trust_score >= 70
                            ? 'Mức độ tin cậy cao - Lịch sử sạch'
                            : result.trust_score >= 40
                            ? 'Cần cẩn trọng - Có dấu hiệu phản ánh nghi vấn'
                            : 'Mức độ rủi ro lừa đảo RẤT CAO'}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Xác suất lừa đảo</span>
                      <span className="text-sm font-bold font-mono text-rose-400">
                        {result.scam_probability !== undefined ? `${result.scam_probability}%` : '---'}
                      </span>
                    </div>
                  </div>

                  {/* Trust Progress Bar */}
                  <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-slate-800">
                    <div
                      className={`h-full transition-all duration-500 ${
                        result.trust_score >= 70
                          ? 'bg-emerald-500'
                          : result.trust_score >= 40
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                      }`}
                      style={{ width: `${result.trust_score}%` }}
                    />
                  </div>

                  {/* Risk Factors Breakdown */}
                  {result.trust_factors && result.trust_factors.length > 0 && (
                    <div className="pt-2 border-t border-slate-900 space-y-1.5 text-xs">
                      <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                        Các yếu tố cấu thành điểm rủi ro:
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {result.trust_factors.map((factor, idx) => (
                          <div
                            key={idx}
                            className="bg-slate-900/90 px-3 py-2 rounded-lg border border-slate-800 flex items-start gap-2"
                          >
                            <span
                              className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded mt-0.5 ${
                                factor.is_negative
                                  ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                                  : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                              }`}
                            >
                              {factor.is_negative ? `-${factor.weight_score}` : `+${factor.weight_score}`}
                            </span>
                            <div className="space-y-0.5 min-w-0">
                              <p className="font-semibold text-slate-200 text-xs truncate">{factor.factor_name}</p>
                              <p className="text-[11px] text-slate-400 line-clamp-1">{factor.description}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {result.report_count_related && result.report_count_related > 0 && (
                <p className="text-xs font-medium text-slate-400 pt-1">
                  Đã có {result.report_count_related} lượt báo cáo riêng biệt liên quan đến số điện thoại này.
                </p>
              )}

              <div className="pt-3 border-t border-slate-800/60 flex items-center justify-between">
                <span className="text-xs text-slate-400">Bạn cũng nhận được liên hệ từ số này?</span>
                <button
                  onClick={() => onGoToReport(phone)}
                  className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 bg-emerald-950/60 px-3 py-1.5 rounded-lg border border-emerald-800/40"
                >
                  Gửi báo cáo ngay <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Guide Card */}
      <div className="bg-slate-900/60 rounded-xl p-5 border border-slate-800/80 text-slate-300 text-xs space-y-2">
        <h4 className="font-semibold text-slate-200 flex items-center gap-1.5 text-sm">
          <HelpCircle className="w-4 h-4 text-emerald-400" /> Nguyên tắc tra cứu an toàn
        </h4>
        <ul className="list-disc pl-4 space-y-1 text-slate-400">
          <li>Truy vấn trực tiếp số điện thoại không lưu vết lịch sử cá nhân công khai.</li>
          <li>
            Mọi cảnh báo công khai trên hệ thống đều tuân thủ nguyên tắc <strong>không lộ số điện thoại cá nhân</strong>.
          </li>
          <li>Kết quả mang tính chất cảnh báo cộng đồng hỗ trợ cảnh giác chủ động.</li>
        </ul>
      </div>
    </div>
  );
};
