import { AlertItem, BlacklistItem, ScamReport, CheckNumberResponse } from '../../src/types';

export interface IServerDataRepository {
  getProviderName(): string;
  getAlerts(params?: { region?: string; limit?: number }): Promise<AlertItem[]>;
  recordAlertFeedback(alertId: string, type: 'encountered' | 'near_miss'): Promise<AlertItem | null>;
  getBlacklist(params?: { type?: string; search?: string }): Promise<BlacklistItem[]>;
  addBlacklistItem(item: Omit<BlacklistItem, 'id' | 'first_seen' | 'last_seen'>): Promise<BlacklistItem>;
  saveReport(report: ScamReport): Promise<ScamReport>;
  getReports(): Promise<ScamReport[]>;
  checkNumber(phone: string): Promise<CheckNumberResponse>;
  seedDemoData(params: { scenario: string; region: string; count: number }): Promise<AlertItem>;
  initDatabase(): Promise<void>;
}
