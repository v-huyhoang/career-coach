import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { CheckNumberSection } from './components/CheckNumberSection';
import { SubmitReportSection } from './components/SubmitReportSection';
import { AlertsDashboard } from './components/AlertsDashboard';
import { AlertDetailModal } from './components/AlertDetailModal';
import { DemoSeederSection } from './components/DemoSeederSection';
import { BlacklistSection } from './components/BlacklistSection';
import { AlertItem, AlertTrendPoint } from './types';
import { dataRepository } from './services/db';
import { ShieldAlert, X } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'check' | 'report' | 'alerts' | 'blacklist' | 'demo'>('check');
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [alertTrends, setAlertTrends] = useState<AlertTrendPoint[]>([]);
  const [selectedRegion, setSelectedRegion] = useState('');
  const [selectedAlert, setSelectedAlert] = useState<AlertItem | null>(null);
  const [loadingAlerts, setLoadingAlerts] = useState(false);
  const [toastAlert, setToastAlert] = useState<AlertItem | null>(null);
  const [prefillPhone, setPrefillPhone] = useState('');

  // Fetch alerts through the Laravel API repository.
  const fetchAlerts = async () => {
    setLoadingAlerts(true);
    try {
      const [data, trends] = await Promise.all([
        dataRepository.getAlerts({ region: selectedRegion }),
        dataRepository.getAlertTrends({ region: selectedRegion }),
      ]);
      setAlerts(data);
      setAlertTrends(trends);
    } catch (err) {
      console.error('Failed to fetch alerts from data repository:', err);
    } finally {
      setLoadingAlerts(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, [selectedRegion]);

  // Subscribe to real-time alerts via Data Repository snapshot / SSE
  useEffect(() => {
    const unsubscribe = dataRepository.subscribeAlerts(
      (updatedAlerts) => {
        setAlerts((prev) => {
          // Detect newly arrived alert for Toast notice
          const newest = updatedAlerts.find((alert) => !prev.some((current) => current.id === alert.id));
          if (newest && prev.length > 0) {
            setToastAlert(newest);
            setTimeout(() => setToastAlert(null), 6000);
          }
          return updatedAlerts;
        });
        dataRepository.getAlertTrends({ region: selectedRegion }).then(setAlertTrends).catch(console.error);
      },
      { region: selectedRegion }
    );

    return () => {
      unsubscribe();
    };
  }, [selectedRegion]);

  const handleGoToReportWithPhone = (phone: string) => {
    setPrefillPhone(phone);
    setActiveTab('report');
  };

  const handleUpdateAlert = (updatedAlert: AlertItem) => {
    setAlerts((prev) => prev.map((a) => (a.id === updatedAlert.id ? updatedAlert : a)));
    if (selectedAlert && selectedAlert.id === updatedAlert.id) {
      setSelectedAlert(updatedAlert);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans antialiased selection:bg-emerald-500 selection:text-slate-950">
      {/* Realtime Toast Banner */}
      {toastAlert && (
        <div className="fixed top-4 right-4 left-4 sm:left-auto sm:max-w-md z-50 animate-bounceIn bg-rose-900 border-2 border-rose-500 text-white rounded-2xl p-4 shadow-2xl flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-rose-500/20 rounded-xl border border-rose-400/40 text-rose-300 shrink-0">
              <ShieldAlert className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <span className="text-[10px] font-bold tracking-wider uppercase text-rose-300">
                [REALTIME ALERT BROADCAST]
              </span>
              <h4 className="text-sm font-bold text-white">{toastAlert.title}</h4>
              <p className="text-xs text-rose-100 mt-0.5 line-clamp-2">{toastAlert.message}</p>
            </div>
          </div>
          <button
            onClick={() => setToastAlert(null)}
            className="p-1 rounded-lg hover:bg-rose-800 text-rose-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        alertCount={alerts.length}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-6">
        {activeTab === 'check' && (
          <CheckNumberSection
            initialPhone={prefillPhone}
            onGoToReport={handleGoToReportWithPhone}
          />
        )}

        {activeTab === 'alerts' && (
          <AlertsDashboard
            alerts={alerts}
            trends={alertTrends}
            selectedRegion={selectedRegion}
            setSelectedRegion={setSelectedRegion}
            onSelectAlert={(alert) => setSelectedAlert(alert)}
            onUpdateAlert={handleUpdateAlert}
            loading={loadingAlerts}
          />
        )}

        {activeTab === 'report' && (
          <SubmitReportSection
            initialPhone={prefillPhone}
            onSuccess={() => {
              fetchAlerts();
            }}
          />
        )}

        {activeTab === 'blacklist' && (
          <BlacklistSection
            onGoToCheck={(phone) => {
              setPrefillPhone(phone);
              setActiveTab('check');
            }}
            onGoToReport={(phone) => {
              handleGoToReportWithPhone(phone);
            }}
          />
        )}

        {activeTab === 'demo' && (
          <DemoSeederSection
            onDemoSeeded={(newAlert) => {
              setSelectedRegion('');
              setAlerts((current) => [newAlert, ...current.filter((alert) => alert.id !== newAlert.id)]);
              setToastAlert(newAlert);
              dataRepository.getAlertTrends().then(setAlertTrends).catch(console.error);
              setTimeout(() => setToastAlert(null), 6000);
              setActiveTab('alerts');
            }}
          />
        )}
      </main>

      {/* Alert Details Modal */}
      <AlertDetailModal
        alert={selectedAlert}
        onClose={() => setSelectedAlert(null)}
        onUpdateAlert={handleUpdateAlert}
      />

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-6 text-center text-xs text-slate-500">
        <div className="max-w-4xl mx-auto px-4 space-y-1">
          <p className="font-semibold text-slate-400">Dự án Mạng lưới Cảnh báo Lừa đảo Thời gian thực — AI Riser Vietnam 2026</p>
          <p className="text-slate-600">Tech Stack: Laravel, Supabase PostgreSQL, Gemini Vision AI, Reverb Realtime</p>
        </div>
      </footer>
    </div>
  );
}
