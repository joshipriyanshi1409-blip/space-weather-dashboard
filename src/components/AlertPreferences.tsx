import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, BellOff, BellRing, X } from 'lucide-react';
import {
  activeAlertLevels,
  ALERT_LEVELS,
  AlertLevelId,
  AlertPrefs,
  describeAlert,
  loadAlertPrefs,
  saveAlertPrefs,
} from '../utils/alertPrefs';

export interface AlertToast {
  id: number;
  title: string;
  body: string;
}

/**
 * Owns the saved preferences and raises an in-app toast (and optionally a
 * browser notification) when a *newly* matching condition appears.
 * `reading` should be what the dashboard is currently displaying.
 */
export function useAlertPrefs(reading: { gScale: string; flareClass: string }, watching: boolean) {
  const [prefs, setPrefsState] = useState<AlertPrefs>(() => loadAlertPrefs());
  const [toasts, setToasts] = useState<AlertToast[]>([]);
  const lastKeyRef = useRef<string | null>(null);
  const idRef = useRef(0);

  const setPrefs = useCallback((next: AlertPrefs) => {
    setPrefsState(next);
    saveAlertPrefs(next);
    lastKeyRef.current = null; // re-evaluate against the new choices
  }, []);

  const pushToast = useCallback((title: string, body: string) => {
    const id = ++idRef.current;
    setToasts((t) => [...t.slice(-2), { id, title, body }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 7000);
  }, []);

  const dismissToast = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const notify = useCallback(
    (title: string, body: string) => {
      pushToast(title, body);
      if (prefs.browser && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification(title, { body });
        } catch {
          // Some browsers only allow notifications from a service worker; the toast still shows.
        }
      }
    },
    [prefs.browser, pushToast]
  );

  const active = watching ? activeAlertLevels(prefs, reading) : [];
  const alert = describeAlert(active, reading);
  const alertKey = alert?.key ?? null;

  useEffect(() => {
    if (!watching) return;
    if (alertKey === null) {
      lastKeyRef.current = null;
      return;
    }
    if (lastKeyRef.current === alertKey) return; // already told them about this state
    lastKeyRef.current = alertKey;
    if (alert) notify(alert.title, alert.body);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alertKey, watching]);

  return { prefs, setPrefs, toasts, dismissToast, notify, activeCount: active.length };
}

export const AlertToasts: React.FC<{ toasts: AlertToast[]; onDismiss: (id: number) => void }> = ({
  toasts,
  onDismiss,
}) => {
  if (toasts.length === 0) return null;
  return (
    <div
      aria-live="polite"
      data-testid="alert-toasts"
      className="pointer-events-none fixed bottom-3 left-3 z-[70] flex w-[min(92vw,340px)] flex-col gap-2"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className="pointer-events-auto flex items-start gap-2.5 rounded-xl border border-[#ff9c38]/60 bg-[#1b1006]/95 p-3 shadow-[0_10px_30px_rgba(0,0,0,0.7)] backdrop-blur-md"
        >
          <BellRing className="mt-0.5 h-4 w-4 shrink-0 text-[#ffbe3b]" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-[#ffd9a0]">{t.title}</div>
            <div className="mt-0.5 text-[11px] leading-relaxed text-[#f3dcc0]">{t.body}</div>
          </div>
          <button
            type="button"
            aria-label="Dismiss alert"
            onClick={() => onDismiss(t.id)}
            className="cursor-pointer rounded p-0.5 text-[#d9b88c] hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};

interface PanelProps {
  prefs: AlertPrefs;
  onChange: (next: AlertPrefs) => void;
  onTest: () => void;
  onClose: () => void;
}

export const AlertPreferencesPanel: React.FC<PanelProps> = ({ prefs, onChange, onTest, onClose }) => {
  const [permission, setPermission] = useState<string>(() =>
    typeof Notification === 'undefined' ? 'unsupported' : Notification.permission
  );

  const toggleLevel = (id: AlertLevelId) => {
    const has = prefs.levels.includes(id);
    onChange({ ...prefs, levels: has ? prefs.levels.filter((l) => l !== id) : [...prefs.levels, id] });
  };

  const toggleBrowser = async () => {
    if (prefs.browser) {
      onChange({ ...prefs, browser: false });
      return;
    }
    if (typeof Notification === 'undefined') return;
    let perm = Notification.permission;
    if (perm === 'default') {
      try {
        perm = await Notification.requestPermission();
      } catch {
        perm = 'denied';
      }
    }
    setPermission(perm);
    if (perm === 'granted') onChange({ ...prefs, browser: true });
  };

  const groups = ['Geomagnetic storm', 'Solar flare'] as const;

  return (
    <div
      role="dialog"
      aria-label="Alert preferences"
      data-testid="alert-preferences"
      className="pointer-events-auto fixed right-3 top-14 z-[60] w-[min(94vw,380px)] rounded-2xl border border-sky-400/55 bg-[#040f24]/97 p-4 shadow-[0_16px_50px_rgba(0,0,0,0.8)] backdrop-blur-md sm:right-7"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-sky-400" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-white">Alert preferences</h3>
        </div>
        <button
          type="button"
          aria-label="Close alert preferences"
          onClick={onClose}
          className="cursor-pointer rounded-lg p-1 text-[#9db4d8] hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <label className="mt-3 flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#4682ff]/30 bg-[#051129]/70 px-3 py-2">
        <span className="text-xs font-semibold text-white">Alerts {prefs.enabled ? 'on' : 'off'}</span>
        <input
          type="checkbox"
          role="switch"
          aria-label="Turn alerts on or off"
          checked={prefs.enabled}
          onChange={(e) => onChange({ ...prefs, enabled: e.target.checked })}
          className="h-4 w-4 cursor-pointer accent-sky-400"
        />
      </label>

      <div className={`mt-3 space-y-3 ${prefs.enabled ? '' : 'opacity-50'}`}>
        {groups.map((group) => (
          <fieldset key={group} disabled={!prefs.enabled}>
            <legend className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
              Tell me about… {group}s
            </legend>
            <div className="mt-1.5 space-y-1">
              {ALERT_LEVELS.filter((l) => l.group === group).map((lvl) => (
                <label
                  key={lvl.id}
                  className="flex cursor-pointer items-start gap-2.5 rounded-lg px-2 py-1.5 hover:bg-white/5"
                >
                  <input
                    type="checkbox"
                    checked={prefs.levels.includes(lvl.id)}
                    onChange={() => toggleLevel(lvl.id)}
                    className="mt-0.5 h-3.5 w-3.5 cursor-pointer accent-sky-400"
                  />
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-[#e6f0ff]">{lvl.label}</span>
                    <span className="block text-[11px] leading-snug text-[#8eaad4]">{lvl.hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}

        <div className="border-t border-white/10 pt-2.5">
          <label className="flex cursor-pointer items-start gap-2.5 px-2">
            <input
              type="checkbox"
              checked={prefs.browser}
              onChange={toggleBrowser}
              disabled={!prefs.enabled || permission === 'unsupported' || permission === 'denied'}
              className="mt-0.5 h-3.5 w-3.5 cursor-pointer accent-sky-400"
            />
            <span className="text-xs text-[#d4e3fa]">
              Also show a browser notification
              <span className="block text-[11px] text-[#8eaad4]">
                {permission === 'unsupported'
                  ? 'This browser does not support notifications.'
                  : permission === 'denied'
                  ? 'Blocked in your browser settings. In-app alerts still work.'
                  : 'Works while this page is open in a tab.'}
              </span>
            </span>
          </label>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
        <p className="text-[11px] leading-snug text-[#8eaad4]">
          Checks the readings shown on the dashboard. Saved on this device only.
        </p>
        <button
          type="button"
          onClick={onTest}
          className="shrink-0 cursor-pointer rounded-lg border border-sky-400/40 px-2.5 py-1 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/15"
        >
          Send test
        </button>
      </div>
    </div>
  );
};

export const BellIcon = ({ on }: { on: boolean }) =>
  on ? <Bell className="h-3.5 w-3.5" aria-hidden="true" /> : <BellOff className="h-3.5 w-3.5" aria-hidden="true" />;
