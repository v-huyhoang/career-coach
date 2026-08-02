import React, { useState } from 'react';
import { Sparkles, Play, CheckCircle2, AlertOctagon } from 'lucide-react';
import { AlertItem } from '../types';

interface DemoSeederSectionProps {
  onDemoSeeded: (alert: AlertItem) => void;
}

interface DemoSeedResult {
  inserted: number;
  cluster_id: string;
  alert: AlertItem;
}

export const DemoSeederSection: React.FC<DemoSeederSectionProps> = ({ onDemoSeeded }) => {
  const [scenario, setScenario] = useState('bank_impersonation');
  const [count, setCount] = useState(12);
  const [region, setRegion] = useState('TP.HCM');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DemoSeedResult | null>(null);

  const handleSeed = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);

    try {
      const res = await fetch('/api/reports/seed-demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scenario, count, region }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || 'Có lỗi khi seed dữ liệu demo');
      }

      if (!data.alert) {
        throw new Error('API không trả về cảnh báo vừa tạo');
      }

      setResult(data);
      onDemoSeeded(data.alert);
    } catch (err: any) {
      alert(err.message || 'Lỗi seed dữ liệu');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="bg-slate-900 border border-amber-500/30 rounded-2xl p-6 sm:p-8 shadow-md">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              Công Cụ Giả Lập Cụm Lừa Đảo
              <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                Demo-Only
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Dành cho Ban Giám Khảo đánh giá tính năng phát hiện cụm đột biến và broadcast real-time.
            </p>
          </div>
        </div>

        <form onSubmit={handleSeed} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Kịch bản lừa đảo mẫu</label>
            <select
              value={scenario}
              onChange={(e) => setScenario(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 text-white border border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="bank_impersonation">Giả danh Ngân hàng (Yêu cầu mã OTP khẩn)</option>
              <option value="police_scam">Giả danh Công an / Toà án (Xử lý án phạt)</option>
              <option value="lottery_scam">Trúng thưởng giả (Yêu cầu nạp tiền trước)</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Số lượng báo cáo giả lập (N)</label>
              <input
                type="number"
                min={1}
                max={20}
                value={count}
                onChange={(e) => setCount(parseInt(e.target.value, 10) || 1)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 text-white border border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Khu vực lan truyền</label>
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 text-white border border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="TP.HCM">TP.HCM</option>
                <option value="Hà Nội">Hà Nội</option>
                <option value="Đà Nẵng">Đà Nẵng</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 text-sm disabled:opacity-60"
          >
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                Đang bơm báo cáo giả lập...
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-slate-950" /> Bơm dữ liệu & Đột biến cụm ngay
              </>
            )}
          </button>
        </form>

        {result && (
          <div className="mt-4 p-4 bg-amber-950/40 border border-amber-800/60 rounded-xl text-xs text-amber-200 space-y-1">
            <p className="font-bold flex items-center gap-1.5 text-amber-300">
              <CheckCircle2 className="w-4 h-4" /> Đã chèn thành công {result.inserted} báo cáo giả lập!
            </p>
            <p className="text-slate-400">
              Cluster ID: <code className="text-amber-400">{result.cluster_id}</code>
            </p>
            <p className="text-slate-300 pt-1">
              Chuyển sang tab <strong>Cảnh báo công khai</strong> hoặc <strong>Tra cứu SĐT (0909000001)</strong> để xem kết quả cập nhật ngay lập tức!
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
