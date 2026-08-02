import { ScamReport, AlertItem, AlertTrendPoint, BlacklistItem, CheckNumberResponse } from '../../types';

export interface IDataRepository {
  /**
   * Returns the human-readable name of the active database provider.
   * Example: "Supabase PostgreSQL (via Laravel API)"
   */
  getProviderName(): string;

  /**
   * Fetch public scam alerts for dashboard & heatmap
   */
  getAlerts(params?: { region?: string; limit?: number }): Promise<AlertItem[]>;

  getAlertTrends(params?: { region?: string }): Promise<AlertTrendPoint[]>;

  /**
   * Realtime subscription for scam alerts through Laravel Reverb.
   * @returns Unsubscribe function
   */
  subscribeAlerts(
    callback: (alerts: AlertItem[]) => void,
    params?: { region?: string; limit?: number }
  ): () => void;

  /**
   * Record community interaction on an alert ("encountered" or "near_miss")
   */
  recordAlertFeedback(alertId: string, type: 'encountered' | 'near_miss'): Promise<AlertItem>;

  /**
   * Fetch national blacklist items with optional filtering & search
   */
  getBlacklist(params?: { type?: string; search?: string }): Promise<BlacklistItem[]>;

  /**
   * Add new item to national blacklist
   */
  addBlacklistItem(item: Omit<BlacklistItem, 'id' | 'first_seen' | 'last_seen'>): Promise<BlacklistItem>;

  /**
   * Submit a new fraud report
   */
  submitReport(report: {
    raw_content: string;
    channel: 'sms' | 'call' | 'zalo' | 'email' | 'other';
    reported_phone?: string;
    region?: string;
  }): Promise<ScamReport>;

  /**
   * Check risk level, trust score and evidence breakdown for phone or bank account
   */
  checkNumber(identifier: string): Promise<CheckNumberResponse>;

  /**
   * Seed initial demo data into database if empty
   */
  seedInitialData(): Promise<{ reportsCount: number; alertsCount: number; blacklistCount: number }>;

  /**
   * Simulate a realtime alert broadcast for demo/testing
   */
  simulateRealtimeAlert(params: { scenario: string; region: string; count: number }): Promise<AlertItem>;
}
