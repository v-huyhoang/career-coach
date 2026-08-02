import React from 'react';
import { ShieldCheck, FileCheck, Users, Info } from 'lucide-react';
import { VerificationBadge } from '../types';

interface VerificationBadgeTagProps {
  badge?: VerificationBadge;
  variant?: 'compact' | 'detailed';
  className?: string;
}

export const VerificationBadgeTag: React.FC<VerificationBadgeTagProps> = ({
  badge,
  variant = 'compact',
  className = ''
}) => {
  if (!badge) {
    // Default fallback to community crowdsourced if undefined
    badge = {
      type: 'community_crowdsourced',
      label: 'Cảnh báo Cộng đồng',
      authority_name: 'Mạng lưới phản ánh cộng đồng',
      description: 'Tổng hợp tự động từ lượt phản ánh độc lập của người dùng'
    };
  }

  const { type, label, authority_name, description } = badge;

  if (type === 'official_agency') {
    return (
      <div className={`inline-flex items-center gap-1.5 ${className}`}>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/90 text-emerald-300 border border-emerald-500/40 text-xs font-semibold shadow-sm">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>{label}</span>
          {authority_name && (
            <span className="text-[10px] bg-emerald-900/80 text-emerald-200 px-1.5 py-0.2 rounded font-medium border border-emerald-700/50">
              {authority_name}
            </span>
          )}
        </span>
        {variant === 'detailed' && description && (
          <p className="text-[11px] text-emerald-400/90 mt-1 flex items-start gap-1">
            <Info className="w-3 h-3 text-emerald-400 shrink-0 mt-0.5" />
            <span>{description}</span>
          </p>
        )}
      </div>
    );
  }

  if (type === 'evidence_verified') {
    return (
      <div className={`inline-flex items-center gap-1.5 ${className}`}>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-950/90 text-purple-300 border border-purple-500/40 text-xs font-semibold shadow-sm">
          <FileCheck className="w-3.5 h-3.5 text-purple-400 shrink-0" />
          <span>{label}</span>
          {authority_name && (
            <span className="text-[10px] bg-purple-900/80 text-purple-200 px-1.5 py-0.2 rounded font-medium border border-purple-700/50">
              {authority_name}
            </span>
          )}
        </span>
        {variant === 'detailed' && description && (
          <p className="text-[11px] text-purple-400/90 mt-1 flex items-start gap-1">
            <Info className="w-3 h-3 text-purple-400 shrink-0 mt-0.5" />
            <span>{description}</span>
          </p>
        )}
      </div>
    );
  }

  // community_crowdsourced
  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/90 text-slate-300 border border-slate-700/80 text-xs font-medium shadow-sm">
        <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span>{label}</span>
      </span>
      {variant === 'detailed' && description && (
        <p className="text-[11px] text-slate-400 mt-1 flex items-start gap-1">
          <Info className="w-3 h-3 text-slate-500 shrink-0 mt-0.5" />
          <span>{description}</span>
        </p>
      )}
    </div>
  );
};
