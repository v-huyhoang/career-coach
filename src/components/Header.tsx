import React from 'react';
import { Shield, AlertTriangle, PhoneCall, PlusCircle, Sparkles, ShieldX, Database } from 'lucide-react';
import { dataRepository } from '../services/db';

interface HeaderProps {
  activeTab: 'check' | 'report' | 'alerts' | 'blacklist' | 'demo';
  setActiveTab: (tab: 'check' | 'report' | 'alerts' | 'blacklist' | 'demo') => void;
  isRealtimeConnected: boolean;
  alertCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  isRealtimeConnected,
  alertCount,
}) => {
  const providerName = dataRepository.getProviderName();

  return (
    <header className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur-md text-white border-b border-slate-800 shadow-sm">
      <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center space-x-2">
          <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-white flex items-center gap-2">
              Chống Lừa Đảo
              <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                PWA
              </span>
            </h1>
            <p className="text-xs text-slate-400">Mạng lưới cảnh báo thời gian thực</p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {/* Active Database Driver Badge */}
          <div
            id="db-provider-badge"
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300 font-semibold"
            title="Repository Design Pattern: Có thể thay thế DB dễ dàng bằng cách đổi Data Driver"
          >
            <Database className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">DB:</span>
            <span>{providerName}</span>
          </div>

          <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700 text-xs">
            <span
              className={`w-2 h-2 rounded-full ${
                isRealtimeConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
              }`}
            />
            <span className="text-slate-300 font-medium hidden sm:inline">
              {isRealtimeConnected ? 'Reverb Live' : 'Kết nối...'}
            </span>
          </div>
        </div>
      </div>

      {/* Navigation tabs */}
      <nav className="max-w-4xl mx-auto px-4 flex border-t border-slate-800 text-sm overflow-x-auto no-scrollbar">
        <button
          onClick={() => setActiveTab('check')}
          className={`py-3 px-4 flex items-center gap-2 font-medium border-b-2 whitespace-nowrap transition-colors ${
            activeTab === 'check'
              ? 'border-emerald-400 text-emerald-400 bg-slate-800/50'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <PhoneCall className="w-4 h-4" />
          Tra cứu SĐT
        </button>

        <button
          onClick={() => setActiveTab('alerts')}
          className={`py-3 px-4 flex items-center gap-2 font-medium border-b-2 whitespace-nowrap transition-colors relative ${
            activeTab === 'alerts'
              ? 'border-emerald-400 text-emerald-400 bg-slate-800/50'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          Cảnh báo công khai
          {alertCount > 0 && (
            <span className="ml-1 px-1.5 py-0.2 text-[11px] font-bold rounded-full bg-amber-500 text-slate-950">
              {alertCount}
            </span>
          )}
        </button>

        <button
          id="header-tab-blacklist"
          onClick={() => setActiveTab('blacklist')}
          className={`py-3 px-4 flex items-center gap-2 font-medium border-b-2 whitespace-nowrap transition-colors ${
            activeTab === 'blacklist'
              ? 'border-emerald-400 text-emerald-400 bg-slate-800/50'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <ShieldX className="w-4 h-4" />
          Danh sách đen
        </button>

        <button
          onClick={() => setActiveTab('report')}
          className={`py-3 px-4 flex items-center gap-2 font-medium border-b-2 whitespace-nowrap transition-colors ${
            activeTab === 'report'
              ? 'border-emerald-400 text-emerald-400 bg-slate-800/50'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <PlusCircle className="w-4 h-4" />
          Gửi báo cáo
        </button>

        <button
          onClick={() => setActiveTab('demo')}
          className={`py-3 px-4 flex items-center gap-2 font-medium border-b-2 whitespace-nowrap transition-colors ml-auto ${
            activeTab === 'demo'
              ? 'border-amber-400 text-amber-300 bg-amber-500/10'
              : 'border-transparent text-amber-400/80 hover:text-amber-300'
          }`}
        >
          <Sparkles className="w-4 h-4 text-amber-400" />
          Demo Giám Khảo
        </button>
      </nav>
    </header>
  );
};
