import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  query,
  where,
  orderBy,
  limit as firestoreLimit,
  onSnapshot,
  increment,
  writeBatch
} from 'firebase/firestore';
import { db } from './firebaseClient';
import { IDataRepository } from './IDataRepository';
import { ScamReport, AlertItem, BlacklistItem, CheckNumberResponse, VerificationBadge } from '../../types';

// Default initial seed data for Firestore bootstrapping
const INITIAL_ALERTS: AlertItem[] = [
  {
    id: 'a-001',
    scam_cluster_id: 'c-001',
    title: 'Cảnh báo: giả danh ngân hàng lan truyền tại TP.HCM',
    message: 'Phát hiện mẫu tin nhắn/cuộc gọi giả danh ngân hàng yêu cầu mã OTP, tăng 12 báo cáo trong vòng 45 phút tại khu vực TP.HCM. Ngân hàng không bao giờ yêu cầu bạn cung cấp OTP qua điện thoại.',
    description: 'Nhiều người dùng tại TP.HCM báo cáo nhận được cuộc gọi và tin nhắn với kịch bản thông báo tài khoản bị tạm khoá hoặc giao dịch bất thường, yêu cầu đọc mã OTP ngay.',
    scam_type: 'giả danh ngân hàng',
    region: 'TP.HCM',
    report_count: 12,
    severity: 'high',
    advice: 'Tuyệt đối không chia sẻ mã OTP, mật khẩu ngân hàng cho bất kỳ ai. Ngân hàng thật không bao giờ yêu cầu mã OTP qua điện thoại.',
    broadcasted_at: '2026-07-20T09:46:00Z',
    encountered_count: 24,
    near_miss_count: 11,
    validation_score: 98,
    verification_badge: {
      type: 'official_agency',
      label: 'Xác minh bởi Cơ Quan Chức Năng',
      authority_name: 'Cục ATTT (NCSC) & VNBA',
      description: 'Đã đối soát với Cục An toàn thông tin và Hiệp hội Ngân hàng Việt Nam'
    }
  },
  {
    id: 'a-002',
    scam_cluster_id: 'c-002',
    title: 'Rủi ro cao: Tổng đài mạo danh Công an phạt nguội & Lệnh bắt giả',
    message: 'Tổng đài tự động thông báo có vi phạm giao thông hoặc liên quan án ma tuý, ép nộp phạt trực tuyến hoặc tải file APK độc hại.',
    description: 'Kẻ gian sử dụng thiết bị giả trạm BTS phát sóng tin nhắn thương hiệu và gọi điện đe dọa nạn nhân, yêu cầu chuyển tiền vào tài khoản tạm giữ giả mạo.',
    scam_type: 'mạo danh công an',
    region: 'Hà Nội',
    report_count: 19,
    severity: 'critical',
    advice: 'Cơ quan Công an, Viện Kiểm sát KHÔNG BAO GIỜ làm việc qua điện thoại hay yêu cầu chuyển tiền trực tuyến.',
    broadcasted_at: '2026-07-25T14:30:00Z',
    encountered_count: 42,
    near_miss_count: 18,
    validation_score: 99,
    verification_badge: {
      type: 'official_agency',
      label: 'Xác minh bởi Cơ Quan Công An',
      authority_name: 'Cục Cảnh Sát Hình Sự (A05) & NCSC',
      description: 'Cảnh báo chính thức đã được Bộ Công an & NCSC phát hành toàn quốc'
    }
  },
  {
    id: 'a-003',
    scam_cluster_id: 'c-003',
    title: 'Cảnh báo cụm lừa đảo: Tuyển dụng xem TikTok nạp tiền nhiệm vụ',
    message: 'Dụ dỗ nạn nhân tham gia nhóm Telegram đánh giá sản phẩm Shopee/TikTok, yêu cầu nạp tiền tăng dần để nhận hoa hồng 30%.',
    description: 'Nạn nhân được trả thưởng 100k-200k ban đầu, sau đó dụ nạp gói 10 triệu - 50 triệu rồi khoá tiền với lý do lỗi cú pháp.',
    scam_type: 'việc nhẹ lương cao',
    region: 'Toàn quốc',
    report_count: 35,
    severity: 'critical',
    advice: 'Không có công việc online nào chỉ xem video mà nhận hàng triệu đồng. Tất cả yêu cầu nạp tiền làm nhiệm vụ đều là lừa đảo.',
    broadcasted_at: '2026-07-28T10:15:00Z',
    encountered_count: 88,
    near_miss_count: 31,
    validation_score: 96,
    verification_badge: {
      type: 'evidence_verified',
      label: 'Đã xác minh qua Minh chứng OCR',
      authority_name: 'Trích xuất Vision AI & Sao kê',
      description: 'Đã thẩm định dựa trên 14 minh chứng ảnh chụp tin nhắn và hoá đơn giao dịch'
    }
  }
];

const INITIAL_BLACKLIST: BlacklistItem[] = [
  {
    id: 'bl-001',
    type: 'phone',
    identifier: '0909000001',
    title: 'Tổng đài tự động giả danh ngân hàng MB / Vietcombank',
    scam_type: 'Giả danh Ngân hàng',
    report_count: 28,
    risk_level: 'critical',
    region: 'TP.HCM',
    first_seen: '2026-07-15T10:00:00Z',
    last_seen: '2026-08-01T08:30:00Z',
    notes: 'Gọi điện báo trừ tiền phí duy trì tài khoản 3.500.000đ, ép đọc mã OTP để huỷ lệnh.',
    verification_badge: {
      type: 'official_agency',
      label: 'Xác minh bởi Liên minh Ngân hàng',
      authority_name: 'VNBA & NCSC',
      description: 'Đã nằm trong danh sách đen liên ngân hàng và Cục ATTT'
    }
  },
  {
    id: 'bl-002',
    type: 'phone',
    identifier: '0912834912',
    title: 'Cán bộ giả danh CSGT thông báo phạt nguội',
    scam_type: 'Mạo danh Công an',
    report_count: 19,
    risk_level: 'high',
    region: 'Hà Nội',
    first_seen: '2026-07-18T14:20:00Z',
    last_seen: '2026-07-31T17:10:00Z',
    notes: 'Mạo danh Phòng CSGT Hà Nội yêu cầu đóng tiền phạt nguội trực tuyến qua link lạ.',
    verification_badge: {
      type: 'official_agency',
      label: 'Xác minh bởi Cơ quan Công an',
      authority_name: 'Phòng CSGT & A05',
      description: 'Số điện thoại mạo danh cơ quan nhà nước đã được kiểm chứng'
    }
  },
  {
    id: 'bl-003',
    type: 'bank_account',
    identifier: '190382910293',
    bank_name: 'MB Bank',
    account_owner: 'NGUYEN VAN A (Tài khoản ảo)',
    title: 'Tài khoản lừa đảo nhận tiền cọc nhiệm vụ TikTok',
    scam_type: 'Tuyển dụng việc nhẹ lương cao',
    report_count: 42,
    risk_level: 'critical',
    region: 'Toàn quốc',
    first_seen: '2026-06-20T09:00:00Z',
    last_seen: '2026-08-01T07:15:00Z',
    notes: 'Nhận tiền nạp nhiệm vụ tăng xem TikTok/Shopee, từ chối cho rút tiền và biến mất.'
  },
  {
    id: 'bl-004',
    type: 'bank_account',
    identifier: '102938475612',
    bank_name: 'VietinBank',
    account_owner: 'LE THI B',
    title: 'STK rác nhận tiền cấp cứu bệnh viện giả mạo',
    scam_type: 'Mạo danh người thân cấp cứu',
    report_count: 15,
    risk_level: 'critical',
    region: 'Đà Nẵng',
    first_seen: '2026-07-22T11:40:00Z',
    last_seen: '2026-07-30T19:00:00Z',
    notes: 'Nhắn tin mạo danh cháu bị tai nạn giao thông cần 20 triệu chuyển gấp cho bác sĩ.'
  },
  {
    id: 'bl-005',
    type: 'phishing_link',
    identifier: 'https://vietcombank-sec-login.top',
    title: 'Website giả mạo giao diện đăng nhập Vietcombank Digibank',
    scam_type: 'Phishing Ngân hàng',
    report_count: 35,
    risk_level: 'critical',
    region: 'Toàn quốc',
    first_seen: '2026-07-10T08:00:00Z',
    last_seen: '2026-08-01T09:00:00Z',
    notes: 'Giao diện bắt chước 99% Vietcombank để chiếm đoạt Tên đăng nhập, Mật khẩu & Smart OTP.'
  },
  {
    id: 'bl-006',
    type: 'phishing_link',
    identifier: 'https://dichvucong-chinhphu-apk.xyz',
    title: 'Đường link tải app giả mạo Cổng Dịch vụ công Quốc gia',
    scam_type: 'Mã độc Trojan APK',
    report_count: 22,
    risk_level: 'critical',
    region: 'TP.HCM',
    first_seen: '2026-07-25T13:00:00Z',
    last_seen: '2026-07-31T22:30:00Z',
    notes: 'Chứa mã độc Spyware tự động đọc tin nhắn SMS và theo dõi màn hình điện thoại Android.'
  }
];

export class FirestoreRepository implements IDataRepository {
  getProviderName(): string {
    return 'Firebase Firestore';
  }

  async seedInitialData(): Promise<{ reportsCount: number; alertsCount: number; blacklistCount: number }> {
    try {
      const alertsRef = collection(db, 'alerts');
      const alertsSnap = await getDocs(alertsRef);

      if (alertsSnap.empty) {
        const batch = writeBatch(db);
        INITIAL_ALERTS.forEach((alert) => {
          const docRef = doc(db, 'alerts', alert.id);
          batch.set(docRef, alert);
        });
        await batch.commit();
      }

      const blacklistRef = collection(db, 'blacklist');
      const blacklistSnap = await getDocs(blacklistRef);

      if (blacklistSnap.empty) {
        const batch = writeBatch(db);
        INITIAL_BLACKLIST.forEach((item) => {
          const docRef = doc(db, 'blacklist', item.id);
          batch.set(docRef, item);
        });
        await batch.commit();
      }

      return {
        reportsCount: 5,
        alertsCount: INITIAL_ALERTS.length,
        blacklistCount: INITIAL_BLACKLIST.length
      };
    } catch (err) {
      console.error('Firestore seed error:', err);
      return { reportsCount: 0, alertsCount: 0, blacklistCount: 0 };
    }
  }

  async getAlerts(params?: { region?: string; limit?: number }): Promise<AlertItem[]> {
    try {
      await this.ensureSeeded();
      const alertsRef = collection(db, 'alerts');
      let q = query(alertsRef, orderBy('broadcasted_at', 'desc'));

      if (params?.region && params.region !== 'Toàn quốc') {
        q = query(alertsRef, where('region', '==', params.region), orderBy('broadcasted_at', 'desc'));
      }

      const snap = await getDocs(q);
      const results: AlertItem[] = [];
      snap.forEach((docSnap) => {
        results.push({ id: docSnap.id, ...docSnap.data() } as AlertItem);
      });

      if (params?.limit) {
        return results.slice(0, params.limit);
      }
      return results;
    } catch (err) {
      console.warn('Firestore getAlerts fallback to backend API:', err);
      const res = await fetch(`/api/alerts?limit=${params?.limit || 20}${params?.region ? `&region=${encodeURIComponent(params.region)}` : ''}`);
      const data = await res.json();
      return data.alerts || [];
    }
  }

  subscribeAlerts(
    callback: (alerts: AlertItem[]) => void,
    params?: { region?: string; limit?: number }
  ): () => void {
    const alertsRef = collection(db, 'alerts');
    let q = query(alertsRef, orderBy('broadcasted_at', 'desc'));

    if (params?.region && params.region !== 'Toàn quốc') {
      q = query(alertsRef, where('region', '==', params.region), orderBy('broadcasted_at', 'desc'));
    }

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items: AlertItem[] = [];
        snapshot.forEach((docSnap) => {
          items.push({ id: docSnap.id, ...docSnap.data() } as AlertItem);
        });
        const finalItems = params?.limit ? items.slice(0, params.limit) : items;
        callback(finalItems);
      },
      (error) => {
        console.warn('Firestore snapshot error, switching to SSE fallback stream:', error);
        // Fallback to SSE stream if Firestore listener hits network/permission issues
        const eventSource = new EventSource('/api/alerts/stream');
        eventSource.addEventListener('ScamAlertBroadcast', (e: MessageEvent) => {
          try {
            const newAlert: AlertItem = JSON.parse(e.data);
            this.getAlerts(params).then(callback);
          } catch (err) {
            console.error('SSE parse error:', err);
          }
        });
      }
    );

    return unsubscribe;
  }

  async recordAlertFeedback(alertId: string, type: 'encountered' | 'near_miss'): Promise<AlertItem> {
    const alertRef = doc(db, 'alerts', alertId);
    const snap = await getDoc(alertRef);

    if (snap.exists()) {
      const data = snap.data() as AlertItem;
      const fieldToInc = type === 'encountered' ? 'encountered_count' : 'near_miss_count';
      const newEncountered = (data.encountered_count || 0) + (type === 'encountered' ? 1 : 0);
      const newNearMiss = (data.near_miss_count || 0) + (type === 'near_miss' ? 1 : 0);
      
      const totalWeight = data.report_count + (newEncountered * 1.5) + (newNearMiss * 2);
      const newValidationScore = Math.min(99, Math.max(82, Math.floor(86 + Math.min(13, totalWeight * 0.25))));

      await updateDoc(alertRef, {
        [fieldToInc]: increment(1),
        validation_score: newValidationScore
      });

      return {
        ...data,
        id: alertId,
        encountered_count: newEncountered,
        near_miss_count: newNearMiss,
        validation_score: newValidationScore
      };
    } else {
      // Fallback API call
      const res = await fetch(`/api/alerts/${alertId}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feedback_type: type })
      });
      const data = await res.json();
      return data.alert;
    }
  }

  async getBlacklist(params?: { type?: string; search?: string }): Promise<BlacklistItem[]> {
    try {
      await this.ensureSeeded();
      const ref = collection(db, 'blacklist');
      const snap = await getDocs(ref);

      let items: BlacklistItem[] = [];
      snap.forEach((docSnap) => {
        items.push({ id: docSnap.id, ...docSnap.data() } as BlacklistItem);
      });

      if (params?.type && params.type !== 'all') {
        items = items.filter((item) => item.type === params.type);
      }

      if (params?.search) {
        const queryStr = params.search.toLowerCase().trim();
        items = items.filter((item) => {
          const idMatch = item.identifier.toLowerCase().includes(queryStr);
          const titleMatch = item.title.toLowerCase().includes(queryStr);
          const scamTypeMatch = item.scam_type.toLowerCase().includes(queryStr);
          const bankMatch = (item.bank_name || '').toLowerCase().includes(queryStr);
          const ownerMatch = (item.account_owner || '').toLowerCase().includes(queryStr);
          return idMatch || titleMatch || scamTypeMatch || bankMatch || ownerMatch;
        });
      }

      return items;
    } catch (err) {
      console.warn('Firestore getBlacklist error, fallback to API:', err);
      const url = `/api/blacklist?type=${params?.type || 'all'}&search=${encodeURIComponent(params?.search || '')}`;
      const res = await fetch(url);
      const data = await res.json();
      return data.blacklist || [];
    }
  }

  async addBlacklistItem(item: Omit<BlacklistItem, 'id' | 'first_seen' | 'last_seen'>): Promise<BlacklistItem> {
    const id = `bl-${Date.now()}`;
    const now = new Date().toISOString();
    const newItem: BlacklistItem = {
      ...item,
      id,
      first_seen: now,
      last_seen: now
    };

    const docRef = doc(db, 'blacklist', id);
    await setDoc(docRef, newItem);
    return newItem;
  }

  async submitReport(reportData: {
    raw_content: string;
    channel: 'sms' | 'call' | 'zalo' | 'email' | 'other';
    reported_phone?: string;
    region?: string;
  }): Promise<ScamReport> {
    const res = await fetch('/api/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reportData)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || 'Lỗi gửi báo cáo');

    const createdReport: ScamReport = {
      id: data.report_id || `r-${Date.now()}`,
      raw_content: reportData.raw_content,
      channel: reportData.channel,
      reported_phone: reportData.reported_phone,
      region: reportData.region,
      status: 'pending',
      created_at: new Date().toISOString()
    };

    // Store in Firestore collection 'reports'
    try {
      const docRef = doc(db, 'reports', createdReport.id);
      await setDoc(docRef, createdReport);
    } catch (err) {
      console.warn('Firestore report save warning:', err);
    }

    return createdReport;
  }

  async checkNumber(phone: string): Promise<CheckNumberResponse> {
    const res = await fetch('/api/check-number', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || 'Lỗi tra cứu');
    return data;
  }

  async simulateRealtimeAlert(params: { scenario: string; region: string; count: number }): Promise<AlertItem> {
    const res = await fetch('/api/reports/seed-demo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params)
    });
    const data = await res.json();

    const scenarioTitleMap: Record<string, string> = {
      bank_scam: 'Giả danh Ngân hàng',
      lottery_scam: 'Trúng thưởng Giả',
      police_scam: 'Giả danh Công an / Phạt nguội'
    };

    const newAlert: AlertItem = {
      id: `demo-${Date.now()}`,
      title: `[DEMO REALTIME] Cảnh báo: ${scenarioTitleMap[params.scenario] || 'Lừa đảo'} bùng phát tại ${params.region}`,
      message: `Hệ thống vừa tự động gom cụm ${params.count} báo cáo độc lập trùng kịch bản tại ${params.region}.`,
      description: 'Phát hiện gia tăng đột biến cuộc gọi và tin nhắn nghi vấn. Vui lòng không thực hiện theo các hướng dẫn nộp tiền.',
      scam_type: scenarioTitleMap[params.scenario] || 'Giả danh Ngân hàng',
      region: params.region,
      report_count: params.count,
      severity: 'high',
      advice: 'Cơ quan nhà nước & ngân hàng không làm việc qua điện thoại hay yêu cầu mã OTP.',
      broadcasted_at: new Date().toISOString(),
      encountered_count: 1,
      near_miss_count: 0,
      validation_score: 95
    };

    // Store directly in Firestore 'alerts' collection as well
    try {
      const docRef = doc(db, 'alerts', newAlert.id);
      await setDoc(docRef, newAlert);
    } catch (err) {
      console.warn('Firestore simulateRealtimeAlert doc save error:', err);
    }

    return newAlert;
  }

  private async ensureSeeded() {
    try {
      const alertsRef = collection(db, 'alerts');
      const snap = await getDocs(query(alertsRef, firestoreLimit(1)));
      if (snap.empty) {
        await this.seedInitialData();
      }
    } catch (err) {
      // Ignore initial seed check network errors
    }
  }
}
