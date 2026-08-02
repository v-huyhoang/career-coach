import React, { useState } from 'react';
import { Send, CheckCircle2, MessageSquare, PhoneCall, AlertCircle, UploadCloud, Sparkles, Image as ImageIcon, Trash2, Check, FileText } from 'lucide-react';
import { ScamChannel } from '../types';

interface SubmitReportSectionProps {
  initialPhone?: string;
  onSuccess?: () => void;
}

export const SubmitReportSection: React.FC<SubmitReportSectionProps> = ({
  initialPhone = '',
  onSuccess,
}) => {
  const [rawContent, setRawContent] = useState('');
  const [channel, setChannel] = useState<ScamChannel>('sms');
  const [reportedPhone, setReportedPhone] = useState(initialPhone);
  const [region, setRegion] = useState('TP.HCM');
  const [loading, setLoading] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // OCR Vision state
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [analyzingImage, setAnalyzingImage] = useState(false);
  const [ocrResultMsg, setOcrResultMsg] = useState<string | null>(null);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Vui lòng chọn tệp hình ảnh hợp lệ (PNG, JPG, WEBP).');
      return;
    }

    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64Data = event.target?.result as string;
      setPreviewImage(base64Data);
      setAnalyzingImage(true);
      setOcrResultMsg(null);
      setError(null);

      try {
        const res = await fetch('/api/reports/analyze-screenshot', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            image_data: base64Data,
            mime_type: file.type,
          }),
        });

        const data = await res.json();
        if (res.ok && data.analysis) {
          const { reported_phone, scam_type, description, evidence_text } = data.analysis;

          if (reported_phone) {
            setReportedPhone(reported_phone);
          }

          const generatedContent = `[Gemini Vision AI Phân Tích Kịch Bản - ${scam_type || 'Lừa đảo'}]\n${description || ''}\n\n[Trích xuất văn bản OCR từ ảnh]:\n${evidence_text || ''}`;
          setRawContent(generatedContent);

          setOcrResultMsg(
            `Đã tự động trích xuất thông tin thành công! ${
              reported_phone ? `SĐT: ${reported_phone} | ` : ''
            }Loại: ${scam_type || 'Nghi vấn lừa đảo'}`
          );
        } else {
          throw new Error(data.error?.message || 'Không thể phân tích ảnh.');
        }
      } catch (err: any) {
        console.error('OCR Error:', err);
        setError('Lỗi khi phân tích ảnh chụp màn hình bằng AI. Bạn có thể tự nhập nội dung thủ công.');
      } finally {
        setAnalyzingImage(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const clearImage = () => {
    setPreviewImage(null);
    setOcrResultMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawContent.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          raw_content: rawContent.trim(),
          channel,
          reported_phone: reportedPhone.trim() || undefined,
          region: region.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || 'Có lỗi xảy ra khi gửi báo cáo');
      }

      setSubmittedId(data.report_id);
      setRawContent('');
      if (onSuccess) onSuccess();
    } catch (err: any) {
      setError(err.message || 'Không thể gửi báo cáo lúc này.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-sm">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-white mb-1">Gửi Báo Cáo Lừa Đảo Mới</h2>
          <p className="text-xs text-slate-400">
            Hệ thống AI sẽ tự động phân tích kịch bản và gom cụm để cảnh báo cộng đồng bất đồng bộ.
          </p>
        </div>

        {submittedId ? (
          <div className="bg-emerald-950/40 border border-emerald-800/60 rounded-xl p-6 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-emerald-300">Gửi báo cáo thành công!</h3>
            <p className="text-xs text-slate-300">
              Mã báo cáo: <code className="bg-slate-900 px-2 py-1 rounded text-emerald-400 font-mono">{submittedId}</code>
            </p>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Cảm ơn bạn đã đóng góp thông tin cho cộng đồng. Báo cáo của bạn đang được phân tích xử lý ngầm (status: pending).
            </p>
            <button
              onClick={() => setSubmittedId(null)}
              className="mt-4 px-5 py-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs rounded-lg transition-colors"
            >
              Gửi thêm báo cáo khác
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* OCR Vision Screenshot Upload Card */}
            <div id="ocr-screenshot-upload-box" className="p-4 bg-slate-950/80 border border-emerald-500/30 rounded-2xl space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-emerald-300">Tự động trích xuất bằng Gemini Vision AI (OCR)</h4>
                    <p className="text-[11px] text-slate-400">Tải ảnh chụp màn hình SMS/Zalo/Telegram để tự động nhận diện SĐT & kịch bản</p>
                  </div>
                </div>
              </div>

              {!previewImage ? (
                <label
                  id="ocr-upload-dropzone"
                  className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-slate-700 hover:border-emerald-500/60 rounded-xl cursor-pointer bg-slate-900/50 hover:bg-slate-900 transition-all text-center group"
                >
                  <UploadCloud className="w-6 h-6 text-slate-400 group-hover:text-emerald-400 transition-colors mb-1.5" />
                  <span className="text-xs font-semibold text-slate-200">Bấm hoặc kéo thả ảnh chụp màn hình vào đây</span>
                  <span className="text-[10px] text-slate-500 mt-0.5">Hỗ trợ PNG, JPG, WEBP (Tự động quét chữ bằng AI)</span>
                  <input
                    id="ocr-file-input"
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="flex items-center justify-between p-3 bg-slate-900 border border-slate-800 rounded-xl">
                  <div className="flex items-center gap-3">
                    <img
                      src={previewImage}
                      alt="Ảnh chụp màn hình"
                      className="w-12 h-12 object-cover rounded-lg border border-slate-700"
                    />
                    <div>
                      {analyzingImage ? (
                        <div className="flex items-center gap-2 text-xs text-emerald-400 font-semibold">
                          <span className="w-3.5 h-3.5 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
                          Gemini Vision AI đang phân tích ảnh chụp màn hình...
                        </div>
                      ) : (
                        <div className="text-xs text-emerald-300 font-medium flex items-center gap-1">
                          <Check className="w-3.5 h-3.5 text-emerald-400" /> Đã phân tích nội dung thành công
                        </div>
                      )}
                      <span className="text-[11px] text-slate-400">Ảnh bằng chứng đã tải lên</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    id="remove-ocr-image-btn"
                    onClick={clearImage}
                    className="p-2 text-slate-400 hover:text-rose-400 transition-colors rounded-lg hover:bg-slate-800"
                    title="Xóa ảnh"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}

              {ocrResultMsg && (
                <div className="text-xs bg-emerald-950/60 border border-emerald-800/60 text-emerald-300 p-2.5 rounded-xl flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{ocrResultMsg}</span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Kênh tiếp nhận <span className="text-rose-400">*</span>
              </label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value as ScamChannel)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 text-white border border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="sms">SMS (Tin nhắn ngắn)</option>
                <option value="call">Cuộc gọi trực tiếp</option>
                <option value="zalo">Zalo / OTT</option>
                <option value="email">Email</option>
                <option value="other">Kênh khác</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Nội dung tin nhắn / Mô tả cuộc gọi <span className="text-rose-400">*</span>
              </label>
              <textarea
                rows={4}
                value={rawContent}
                onChange={(e) => setRawContent(e.target.value)}
                maxLength={2000}
                placeholder="Nhập toàn bộ nội dung tin nhắn lừa đảo hoặc mô tả cuộc gọi của đối tượng (tối đa 2000 ký tự)..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 text-white placeholder-slate-500 border border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                required
              />
              <span className="text-[11px] text-slate-500 float-right mt-1">
                {rawContent.length}/2000
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5 truncate">
                  Số điện thoại nghi ngờ <span className="text-slate-500 font-normal text-[11px]">(Tùy chọn, chỉ nhập số)</span>
                </label>
                <input
                  id="report-phone-number-input"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={reportedPhone}
                  onChange={(e) => setReportedPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="Ví dụ: 0909000001"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 text-white placeholder-slate-500 border border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5 truncate">
                  Tỉnh / Thành phố
                </label>
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 text-white border border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="TP.HCM">TP. Hồ Chí Minh</option>
                  <option value="Hà Nội">Hà Nội</option>
                  <option value="Đà Nẵng">Đà Nẵng</option>
                  <option value="Cần Thơ">Cần Thơ</option>
                  <option value="Hải Phòng">Hải Phòng</option>
                  <option value="Toàn quốc">Toàn quốc / Khác</option>
                </select>
              </div>
            </div>

            {error && (
              <div className="p-3 bg-rose-950/40 border border-rose-800/60 rounded-xl text-xs text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !rawContent.trim()}
              className="w-full mt-2 py-3 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 text-sm disabled:opacity-50"
            >
              {loading ? (
                <>
                  <span className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                  Đang xử lý 202 Accepted...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" /> Gửi báo cáo an toàn
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
