import React from 'react';
import { Bell, RefreshCw } from 'lucide-react';

export type NavTab = 'dashboard' | 'forecast' | 'impacts' | 'learn' | 'classroom';

interface TopNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  activityLevel: 'normal' | 'elevated';
  dataMode: 'live' | 'simulation';
  isLiveConnected: boolean;
  isRefreshing: boolean;
  opacity: number;
  onSelectLiveMode: () => void;
  onSelectActivityLevel: (level: 'normal' | 'elevated') => void;
  onRefreshLive: () => void;
  /** Optional alert-preferences bell. Omit to hide it. */
  onToggleAlerts?: () => void;
  alertsOn?: boolean;
  alertCount?: number;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  onSelectTab,
  activityLevel,
  dataMode,
  isLiveConnected,
  isRefreshing,
  opacity,
  onSelectLiveMode,
  onSelectActivityLevel,
  onRefreshLive,
  onToggleAlerts,
  alertsOn = false,
  alertCount = 0,
}) => {
  if (opacity <= 0.02) return null;

  const isElevated = activityLevel === 'elevated';
  const navTabs: { id: NavTab; label: string }[] = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'forecast', label: 'Forecast' },
    { id: 'impacts', label: 'Impacts' },
    { id: 'learn', label: 'Learn' },
    { id: 'classroom', label: 'Classroom' },
  ];

  return (
    <header
      data-testid="top-nav"
      style={{ opacity }}
      className="pointer-events-auto relative z-30 w-full border-b border-[#4682ff]/30 bg-[#040c1f]/75 transition-opacity duration-300"
    >
      <div className="mx-auto flex w-full max-w-[1380px] flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 sm:px-7">
        {/* Left brand */}
        <button
          type="button"
          onClick={() => onSelectTab('dashboard')}
          className="flex cursor-pointer items-center gap-2.5 text-left transition-opacity hover:opacity-90"
        >
          <svg
            width="28"
            height="20"
            viewBox="0 0 52 36"
            aria-hidden="true"
            className="shrink-0 sm:h-[22px] sm:w-[30px]"
          >
            <ellipse
              cx="26"
              cy="18"
              rx="22"
              ry="7.5"
              fill="none"
              stroke="#60a5fa"
              strokeWidth="2.8"
              transform="rotate(-20 26 18)"
            />
            <circle
              cx="26"
              cy="18"
              r="8.5"
              fill="#60a5fa"
              fillOpacity="0.25"
              stroke="#bfdbfe"
              strokeWidth="2"
            />
          </svg>
          <span className="text-sm font-bold tracking-tight text-white sm:text-lg">
            SpaceWeather Hub
          </span>
        </button>

        {/* Center navigation: Dashboard, Forecast, Impacts, Learn (Solar Activity stays in dashboard card) */}
        <nav aria-label="Primary sections" className="flex flex-wrap items-center gap-1 sm:gap-2">
          {navTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium transition-all sm:px-3.5 sm:py-1.5 sm:text-[13px] ${
                  isActive
                    ? 'border-[#5ea3ff]/75 bg-[#173e82]/70 text-white shadow-[0_0_14px_rgba(70,130,255,0.38)]'
                    : 'border-transparent text-[#bdd2f0] hover:bg-white/5 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Right mode selector & Live Data indicator */}
        <div className="flex items-center gap-2">
          {onToggleAlerts && (
            <button
              type="button"
              onClick={onToggleAlerts}
              data-testid="alerts-bell"
              aria-label={alertsOn ? 'Alert preferences (alerts on)' : 'Alert preferences (alerts off)'}
              title="Choose which alert levels to be notified about"
              className={`relative inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border transition-colors ${
                alertsOn
                  ? 'border-sky-400/60 bg-sky-500/20 text-sky-100 hover:bg-sky-500/30'
                  : 'border-[#3a6ec4]/45 bg-[#071530]/80 text-[#9bb4da] hover:text-white'
              }`}
            >
              <Bell className="h-3.5 w-3.5" aria-hidden="true" />
              {alertCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#ff7b1c] shadow-[0_0_8px_#ff7b1c]" aria-hidden="true" />
              )}
            </button>
          )}
          <div className="hidden items-center rounded-lg border border-[#3a6ec4]/45 bg-[#071530]/80 p-0.5 font-mono text-[11px] md:inline-flex">
            <button
              type="button"
              onClick={onSelectLiveMode}
              className={`cursor-pointer rounded-md px-2 py-0.5 transition-colors ${
                dataMode === 'live'
                  ? 'bg-sky-500/30 text-sky-100'
                  : 'text-[#9bb4da] hover:text-white'
              }`}
            >
              Live
            </button>
            <button
              type="button"
              onClick={() => onSelectActivityLevel('normal')}
              className={`cursor-pointer rounded-md px-2 py-0.5 transition-colors ${
                dataMode === 'simulation' && !isElevated
                  ? 'bg-emerald-500/25 text-emerald-200'
                  : 'text-[#9bb4da] hover:text-white'
              }`}
            >
              Normal
            </button>
            <button
              type="button"
              onClick={() => onSelectActivityLevel('elevated')}
              className={`cursor-pointer rounded-md px-2 py-0.5 transition-colors ${
                dataMode === 'simulation' && isElevated
                  ? 'bg-orange-500/30 text-orange-200'
                  : 'text-[#9bb4da] hover:text-white'
              }`}
            >
              Elevated
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onSelectLiveMode();
              onRefreshLive();
            }}
            data-testid="telemetry-badge"
            title="Refresh live NOAA, NASA, and ISRO feeds"
            className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors sm:px-3 sm:text-xs ${
              dataMode === 'live' && isLiveConnected
                ? 'border-[#36e26b]/55 bg-[#082417]/80 text-[#9ef7be] hover:bg-[#0d3321]/85'
                : isElevated
                ? 'border-[#ff9c38]/55 bg-[#261408]/80 text-[#ffd3a3] hover:bg-[#361c0b]/85'
                : 'border-sky-400/50 bg-[#071b36]/80 text-sky-200 hover:bg-[#0b274d]/85'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                dataMode === 'live' && isLiveConnected
                  ? 'bg-[#36e26b] shadow-[0_0_8px_#36e26b]'
                  : isElevated
                  ? 'bg-[#ff7b1c] shadow-[0_0_8px_#ff7b1c]'
                  : 'bg-sky-400 shadow-[0_0_8px_#38bdf8]'
              }`}
              aria-hidden="true"
            />
            <span>{dataMode === 'live' && isLiveConnected ? 'Live Data' : 'Simulated'}</span>
            <RefreshCw
              className={`h-3 w-3 opacity-80 ${isRefreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </header>
  );
};
