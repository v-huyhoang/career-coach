import { IDataRepository } from './IDataRepository';
import { ScamReport, AlertItem, BlacklistItem, CheckNumberResponse } from '../../types';

export class ApiRepository implements IDataRepository {
  getProviderName(): string {
    return 'Firebase Firestore (via Express Backend Repository)';
  }

  async seedInitialData(): Promise<{ reportsCount: number; alertsCount: number; blacklistCount: number }> {
    return { reportsCount: 5, alertsCount: 3, blacklistCount: 6 };
  }

  async getAlerts(params?: { region?: string; limit?: number }): Promise<AlertItem[]> {
    const url = `/api/alerts?limit=${params?.limit || 20}${params?.region ? `&region=${encodeURIComponent(params.region)}` : ''}`;
    const res = await fetch(url);
    const data = await res.json();
    return data.alerts || [];
  }

  subscribeAlerts(
    callback: (alerts: AlertItem[]) => void,
    params?: { region?: string; limit?: number }
  ): () => void {
    const eventSource = new EventSource('/api/alerts/stream');
    
    // Initial fetch
    this.getAlerts(params).then(callback);

    const handleEvent = () => {
      this.getAlerts(params).then(callback);
    };

    eventSource.addEventListener('ScamAlertBroadcast', handleEvent);
    eventSource.onerror = (err) => {
      console.warn('Realtime SSE stream warning:', err);
    };

    return () => {
      eventSource.removeEventListener('ScamAlertBroadcast', handleEvent);
      eventSource.close();
    };
  }

  async recordAlertFeedback(alertId: string, type: 'encountered' | 'near_miss'): Promise<AlertItem> {
    const res = await fetch(`/api/alerts/${alertId}/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ feedback_type: type })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || 'Lỗi cập nhật phản hồi');
    return data.alert;
  }

  async getBlacklist(params?: { type?: string; search?: string }): Promise<BlacklistItem[]> {
    const url = `/api/blacklist?type=${params?.type || 'all'}&search=${encodeURIComponent(params?.search || '')}`;
    const res = await fetch(url);
    const data = await res.json();
    return data.blacklist || [];
  }

  async addBlacklistItem(item: Omit<BlacklistItem, 'id' | 'first_seen' | 'last_seen'>): Promise<BlacklistItem> {
    const newItem: BlacklistItem = {
      ...item,
      id: `bl-${Date.now()}`,
      first_seen: new Date().toISOString(),
      last_seen: new Date().toISOString()
    };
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

    return {
      id: data.report_id || `r-${Date.now()}`,
      raw_content: reportData.raw_content,
      channel: reportData.channel,
      reported_phone: reportData.reported_phone,
      region: reportData.region,
      status: 'pending',
      created_at: new Date().toISOString()
    };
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
    if (data.alert) return data.alert;

    const alerts = await this.getAlerts({ region: params.region });
    return alerts[0];
  }
}
