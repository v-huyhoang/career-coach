export type ScamChannel = 'sms' | 'call' | 'zalo' | 'email' | 'other';

export type SeverityLevel = 'low' | 'medium' | 'high' | 'critical';

export type RiskLevel = 'unknown' | 'low' | 'medium' | 'high' | 'critical';

export type ClusterStatus = 'new' | 'pending_review' | 'verified' | 'rejected';

export interface GeminiAnalysis {
  scam_type: string;
  severity: SeverityLevel;
  confidence: number;
  keywords: string[];
  summary: string;
}

export interface ScamReport {
  id: string;
  raw_content: string;
  channel: ScamChannel;
  reported_phone?: string;
  region?: string;
  gemini_analysis?: GeminiAnalysis;
  status: 'pending' | 'processed' | 'failed';
  created_at: string;
}

export interface ScamCluster {
  id: string;
  scam_type: string;
  region?: string;
  similarity_threshold: number;
  report_count: number;
  reporter_diversity_score: number;
  first_reported_at: string;
  last_reported_at: string;
  severity: SeverityLevel;
  status: ClusterStatus;
}

export type VerificationSourceType = 'official_agency' | 'evidence_verified' | 'community_crowdsourced';

export interface VerificationBadge {
  type: VerificationSourceType;
  label: string;
  authority_name?: string;
  description: string;
}

export interface AlertItem {
  id: string;
  scam_cluster_id?: string;
  title: string;
  message?: string;
  description?: string;
  scam_type: string;
  region?: string;
  report_count: number;
  severity: SeverityLevel;
  advice?: string;
  broadcasted_at: string;
  encountered_count?: number;
  near_miss_count?: number;
  validation_score?: number;
  verification_badge?: VerificationBadge;
}

export interface AlertTrendPoint {
  date: string;
  count: number;
  critical_count: number;
}

export type BlacklistCategory = 'phone' | 'bank_account' | 'phishing_link';

export interface BlacklistItem {
  id: string;
  type: BlacklistCategory;
  identifier: string;
  title: string;
  scam_type: string;
  report_count: number;
  risk_level: SeverityLevel;
  region?: string;
  first_seen: string;
  last_seen: string;
  notes?: string;
  bank_name?: string;
  account_owner?: string;
  verification_badge?: VerificationBadge;
}

export interface TrustFactor {
  factor_name: string;
  weight_score: number;
  description: string;
  is_negative: boolean;
}

export interface CheckNumberResponse {
  risk_level: RiskLevel;
  matched_cluster: boolean;
  scam_type?: string;
  report_count_related?: number;
  confidence?: 'unverified' | 'verified';
  message: string;
  trust_score?: number; // 0 to 100 (100 = completely safe, 0 = critical risk)
  scam_probability?: number; // 0 to 100%
  trust_factors?: TrustFactor[];
  evidence_verified_count?: number;
  last_reported_at?: string;
  verification_badge?: VerificationBadge;
  cache_hit?: boolean;
  execution_time_ms?: number;
}
