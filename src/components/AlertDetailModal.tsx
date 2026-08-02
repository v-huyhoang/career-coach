import React, { useState } from 'react';
import { X, ShieldAlert, MapPin, Users, Calendar, AlertCircle, Share2, Check, AlertTriangle, ShieldX, Copy, ShieldCheck, Hand, AlertOctagon } from 'lucide-react';
import { AlertItem } from '../types';
import { VerificationBadgeTag } from './VerificationBadgeTag';

interface AlertDetailModalProps {
  alert: AlertItem | null;
  onClose: () => void;
  onUpdateAlert?: (alert: AlertItem) => void;
}

export const AlertDetailModal: React.FC<AlertDetailModalProps> = ({ alert, onClose, onUpdateAlert }) => {
  const [copiedText, setCopiedText] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [userFeedback, setUserFeedback] = useState<'encountered' | 'near_miss' | null>(null);

  if (!alert) return null;

  const handleFeedback = async (type: 'encountered' | 'near_miss') => {
    setUserFeedback(type);
    try {
      const res = await fetch(`/api/alerts/${alert.id}/feedback`, {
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
      console.error('Failed to submit feedback from modal:', err);
    }
  };

  // Generate dynamic red flag indicators based on scam type
  const getScamRedFlags = (scamType: string): string[] => {
    const typeLower = (scamType || '').toLowerCase();
    if (typeLower.includes('ngân hàng')) {
      return [
        'Yêu cầu cung cấp mã OTP, Mật khẩu SMS/Smart Banking ngay lập tức qua cuộc gọi/link.',
        'Đe dọa sẽ "Khoá tài khoản", "Tạm dừng giao dịch" hoặc "Trừ tiền dịch vụ" nếu không xử lý ngay.',
        'Gửi đường link giả mạo giao diện trang chủ ngân hàng có tên miền lạ (ví dụ: .top, .xyz, .cc).',
        'Yêu cầu chuyển toàn bộ tiền sang "Tài khoản an toàn của cơ quan điều tra/ngân hàng".'
      ];
    }
    if (typeLower.includes('công an') || typeLower.includes('toà án')) {
      return [
        'Xưng danh Cảnh sát giao thông, Viện kiểm sát hoặc Công an gọi điện thông báo "Lệnh bắt/Phạt nguội".',
        'Yêu cầu không được tiết lộ cho bất kỳ ai, tuyệt đối giữ bí mật trong lúc cuộc gọi diễn ra.',
        'Ép buộc tải phần mềm lạ dạng file APK về điện thoại để "xác minh hồ sơ".',
        'Yêu cầu chuyển tiền đặt cọc hoặc tiền bảo lãnh vào tài khoản cá nhân do kẻ gian chỉ định.'
      ];
    }
    if (typeLower.includes('người thân') || typeLower.includes('bạn bè') || typeLower.includes('cấp cứu')) {
      return [
        'Mạo danh con cái, cháu hoặc bạn bè gọi điện/nhắn tin báo nạn "Con đang cấp cứu ở bệnh viện".',
        'Sử dụng công nghệ AI Deepfake giả dạng giọng nói/hình ảnh quen thuộc nhưng tín hiệu chập chờn.',
        'Hối thúc chuyển khoản ngay lập tức đóng viện phí/tiền bảo lãnh trong vòng 15-30 phút.',
        'Từ chối cuộc gọi video kéo dài hoặc viện lý do "máy hết pin", "đang ở phòng cấp cứu".'
      ];
    }
    if (typeLower.includes('việc nhẹ') || typeLower.includes('lương cao') || typeLower.includes('tuyển dụng')) {
      return [
        'Tuyển dụng vị trí "Xem video TikTok", "Đánh giá sản phẩm Shopee" nhận 300k - 1 triệu/ngày.',
        'Yêu cầu nạp trước một khoản tiền nhỏ làm "nhiệm vụ" để nhận lại tiền gốc + hoa hồng cao.',
        'Những lần đầu trả thưởng rất uy tín để tạo niềm tin, sau đó nâng dần số tiền nhiệm vụ lên hàng chục triệu.',
        'Viện lý do "Cú pháp sai", "Hệ thống lỗi" để khóa tiền và ép nạn nhân nạp thêm tiền mới cho rút.'
      ];
    }
    if (typeLower.includes('shipper') || typeLower.includes('giao hàng')) {
      return [
        'Gọi điện báo có đơn hàng COD cần thanh toán hoặc đơn quà tặng nhưng yêu cầu chuyển khoản trước.',
        'Gửi mã QR thanh toán hoặc link giả mạo dịch vụ giao hàng Tiết Kiệm / Shopee Express.',
        'Xung đột thông tin đơn hàng khi người nhận hỏi lại loại hàng hóa thực tế.'
      ];
    }
    return [
      'Tạo tâm lý vô cùng khẩn cấp, hối thúc nạn nhân hành động nhanh mà không kịp suy nghĩ.',
      'Yêu cầu chuyển khoản vào tài khoản cá nhân tại các ngân hàng khác nhau.',
      'Yêu cầu truy cập các đường link lạ không rõ nguồn gốc hoặc cài đặt ứng dụng APK.',
      'Yêu cầu giữ bí mật thông tin giao dịch, không hỏi ý kiến người thân hay công an.'
    ];
  };

  // Generate sample identifiers associated with this cluster
  const getAssociatedIdentifiers = (alert: AlertItem) => {
    const isBank = (alert.scam_type || '').toLowerCase().includes('ngân hàng');
    const isPolice = (alert.scam_type || '').toLowerCase().includes('công an');
    const isRelative = (alert.scam_type || '').toLowerCase().includes('người thân');

    if (isBank) {
      return [
        { type: 'SĐT', value: '0912.834.xxx', reports: alert.report_count, risk: 'Cực kỳ nguy hiểm' },
        { type: 'STK Ngân hàng', value: '1903829xxxx (MB Bank - NGUYEN VAN A)', reports: Math.max(3, Math.floor(alert.report_count * 0.7)), risk: 'Nghi vấn lừa đảo' },
        { type: 'Link độc hại', value: 'https://vietcombank-login-sec.top', reports: Math.max(2, Math.floor(alert.report_count * 0.5)), risk: 'Phishing Site' },
      ];
    } else if (isPolice) {
      return [
        { type: 'SĐT', value: '024.999.xxxx', reports: alert.report_count, risk: 'Giả danh cơ quan công an' },
        { type: 'SĐT', value: '0888.192.xxx', reports: Math.max(2, Math.floor(alert.report_count * 0.6)), risk: 'Nghi vấn mạo danh' },
        { type: 'App APK', value: 'Cổng Dịch Vụ Công Bộ Công An (Gia Mạo).apk', reports: Math.max(2, Math.floor(alert.report_count * 0.4)), risk: 'Mã độc chiếm quyền' },
      ];
    } else if (isRelative) {
      return [
        { type: 'SĐT', value: '0378.912.xxx', reports: alert.report_count, risk: 'Mạo danh cấp cứu' },
        { type: 'STK Ngân hàng', value: '1029384xxxx (VietinBank - LE THI B)', reports: Math.max(2, Math.floor(alert.report_count * 0.8)), risk: 'Tài khoản nhận tiền ma' },
      ];
    } else {
      return [
        { type: 'SĐT', value: '0905.123.xxx', reports: alert.report_count, risk: 'Độc hại cao' },
        { type: 'STK Ngân hàng', value: '9990123xxxx (TPBank - INCORRECT)', reports: Math.max(2, Math.floor(alert.report_count * 0.6)), risk: 'Tài khoản ảo' },
      ];
    }
  };

  const redFlags = getScamRedFlags(alert.scam_type);
  const identifiers = getAssociatedIdentifiers(alert);

  const handleShareText = async () => {
    const shareText = `🚨 [CẢNH BÁO LỪA ĐẢO CỦA CỘNG ĐỒNG]\n📌 Kịch bản: ${alert.title}\n📍 Khu vực gia tăng: ${alert.region || 'Toàn quốc'}\n👥 Lượt báo cáo: ${alert.report_count} vụ\n\n💡 Lời khuyên phòng tránh:\n${alert.advice || 'Tuyệt đối không đọc OTP hay chuyển tiền cho số lạ.'}\n\n👉 Kiểm tra các số điện thoại & STK lừa đảo tại Mạng Lưới Cảnh Báo Lừa Đảo.`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: alert.title,
          text: shareText,
          url: window.location.href,
        });
        return;
      } catch (err) {
        // Fallback to clipboard if user cancels or share API fails
      }
    }

    navigator.clipboard.writeText(shareText);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2500);
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div id="alert-detail-modal-backdrop" className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div id="alert-detail-modal-container" className="bg-slate-900 border border-slate-800 w-full max-w-2xl rounded-2xl p-6 shadow-2xl text-white space-y-6 my-8 animate-scaleUp">
        {/* Header */}
        <div id="alert-detail-modal-header" className="flex items-start justify-between gap-3 pb-4 border-b border-slate-800">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 shrink-0 mt-0.5">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-950/80 border border-emerald-800/60">
                  {alert.scam_type}
                </span>
                <span className="text-[11px] font-bold text-rose-400 uppercase tracking-wider px-2 py-0.5 rounded-md bg-rose-950/80 border border-rose-800/60">
                  {alert.severity === 'critical' ? 'Rất khẩn cấp' : alert.severity === 'high' ? 'Nguy cơ cao' : 'Khả nghi'}
                </span>
                <VerificationBadgeTag badge={alert.verification_badge} variant="compact" />
              </div>
              <h3 className="text-lg font-bold text-white leading-snug">{alert.title}</h3>
            </div>
          </div>
          <button
            id="alert-detail-modal-close-btn"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Stats Grid */}
        <div id="alert-detail-stats-grid" className="grid grid-cols-3 gap-2 p-3.5 bg-slate-950 rounded-xl text-xs text-slate-300 border border-slate-800/80">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
            <div>
              <div className="text-[10px] text-slate-500 font-medium">Khu vực phát hiện</div>
              <div className="font-semibold text-slate-200">{alert.region || 'Toàn quốc'}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-amber-400 shrink-0" />
            <div>
              <div className="text-[10px] text-slate-500 font-medium">Báo cáo trùng khớp</div>
              <div className="font-semibold text-amber-300">{alert.report_count} Vụ báo cáo</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-sky-400 shrink-0" />
            <div>
              <div className="text-[10px] text-slate-500 font-medium">Thời gian bùng phát</div>
              <div className="font-semibold text-slate-200">
                {new Date(alert.broadcasted_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
          </div>
        </div>

        {/* Description & Red Flags */}
        <div className="space-y-4 text-sm">
          {/* Summary Description */}
          <div>
            <h4 className="font-semibold text-slate-300 text-xs uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-slate-400" /> Tóm tắt kịch bản lừa đảo
            </h4>
            <p className="text-slate-300 leading-relaxed bg-slate-950/80 p-4 rounded-xl border border-slate-800 text-xs sm:text-sm">
              {alert.description || alert.message}
            </p>
          </div>

          {/* Red Flags / Key signs */}
          <div>
            <h4 className="font-semibold text-amber-400 text-xs uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" /> Dấu hiệu nhận biết đặc trưng
            </h4>
            <div className="bg-amber-950/20 border border-amber-900/40 rounded-xl p-3.5 space-y-2">
              {redFlags.map((flag, idx) => (
                <div key={idx} className="flex items-start gap-2.5 text-xs text-amber-100/90 leading-relaxed">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0 mt-1.5" />
                  <span>{flag}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Clustered Related Identifiers */}
          <div>
            <h4 className="font-semibold text-rose-400 text-xs uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <ShieldX className="w-4 h-4" /> Danh sách SĐT / STK / Link độc hại bị gom cụm
            </h4>
            <div className="bg-slate-950 rounded-xl border border-slate-800 divide-y divide-slate-800/60 overflow-hidden">
              {identifiers.map((item, idx) => (
                <div key={idx} className="p-3 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-medium text-[10px] shrink-0">
                      {item.type}
                    </span>
                    <span className="font-mono text-rose-200 font-semibold">{item.value}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] text-slate-400">{item.reports} trùng khớp</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-950/80 text-rose-300 border border-rose-900">
                      {item.risk}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Official Safety Advice */}
          <div>
            <h4 className="font-semibold text-emerald-400 text-xs uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4" /> Lời khuyên phòng tránh khẩn cấp
            </h4>
            <div className="bg-emerald-950/30 border border-emerald-800/50 p-4 rounded-xl text-emerald-200 text-xs leading-relaxed font-medium">
              {alert.advice || 'Tuyệt đối không làm theo các hướng dẫn chuyển tiền, không đọc mã OTP hay bấm vào đường link lạ gửi qua tin nhắn. Hãy cảnh báo cho người thân ngay.'}
            </div>
          </div>

          {/* Community Feedback & Validation Index */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-semibold text-sky-400 text-xs uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" /> Xác thực & Phản hồi cộng đồng
              </h4>
              <span className="text-xs font-bold text-emerald-400 bg-emerald-950/80 border border-emerald-800/80 px-2.5 py-0.5 rounded-full">
                Chỉ số tin cậy: {alert.validation_score || 95}%
              </span>
            </div>
            <div className="bg-slate-950/90 border border-slate-800 p-4 rounded-xl space-y-3">
              <p className="text-xs text-slate-300">
                Bạn đã từng tiếp xúc với kịch bản lừa đảo này chưa? Phản hồi của bạn giúp hệ thống tính toán chỉ số nguy cơ chính xác hơn cho cộng đồng:
              </p>
              <div className="flex flex-col sm:flex-row items-center gap-2.5">
                <button
                  id={`modal-feedback-encountered-btn-${alert.id}`}
                  onClick={() => handleFeedback('encountered')}
                  className={`w-full sm:flex-1 py-2 px-3 rounded-xl text-xs font-semibold border transition-all flex items-center justify-center gap-2 ${
                    userFeedback === 'encountered'
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/60 shadow-sm'
                      : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-700'
                  }`}
                >
                  <Hand className="w-4 h-4 text-emerald-400" />
                  <span>Tôi đã gặp trường hợp này ({alert.encountered_count || 0})</span>
                </button>

                <button
                  id={`modal-feedback-nearmiss-btn-${alert.id}`}
                  onClick={() => handleFeedback('near_miss')}
                  className={`w-full sm:flex-1 py-2 px-3 rounded-xl text-xs font-semibold border transition-all flex items-center justify-center gap-2 ${
                    userFeedback === 'near_miss'
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/60 shadow-sm'
                      : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-700'
                  }`}
                >
                  <AlertOctagon className="w-4 h-4 text-amber-400" />
                  <span>Tôi đã suýt bị lừa ({alert.near_miss_count || 0})</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div id="alert-detail-modal-actions" className="pt-3 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              id="share-alert-text-btn"
              onClick={handleShareText}
              className="flex-1 sm:flex-initial px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
            >
              {copiedText ? (
                <>
                  <Check className="w-4 h-4" /> Đã sao chép nội dung!
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4" /> Chia sẻ cảnh báo này
                </>
              )}
            </button>

            <button
              id="copy-alert-link-btn"
              onClick={handleCopyLink}
              className="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-xs rounded-xl transition-colors flex items-center justify-center gap-1.5"
              title="Sao chép đường dẫn trực tiếp"
            >
              {copiedLink ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>

          <button
            id="alert-modal-close-confirm-btn"
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl transition-colors"
          >
            Đã hiểu & Đóng
          </button>
        </div>
      </div>
    </div>
  );
};

