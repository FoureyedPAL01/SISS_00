import React, { useState } from 'react';
import { Bell, AlertTriangle, Info, CheckCircle, XCircle, Plus, Trash2, ToggleLeft, ToggleRight, Clock } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { activeAlerts as initAlerts, alertRules as initRules, metricLabels, operatorLabels, ActiveAlert, AlertRule } from '../data/mockData';

function timeAgo(date: Date) {
  const sec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (sec < 60) return `${sec}s ago`;
  if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
  return `${Math.floor(sec / 86400)}d ago`;
}

const alertTypeConfig = {
  warning: { icon: AlertTriangle, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-950/30', border: 'border-amber-200 dark:border-amber-800' },
  error: { icon: XCircle, color: 'text-red-600 dark:text-red-400', bg: 'bg-red-50 dark:bg-red-950/30', border: 'border-red-200 dark:border-red-800' },
  info: { icon: Info, color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-50 dark:bg-blue-950/30', border: 'border-blue-200 dark:border-blue-800' },
  success: { icon: CheckCircle, color: 'text-green-600 dark:text-green-400', bg: 'bg-green-50 dark:bg-green-950/30', border: 'border-green-200 dark:border-green-800' },
};

export default function Alerts() {
  const { themeClasses } = useSettings();
  const [alerts, setAlerts] = useState<ActiveAlert[]>(initAlerts);
  const [rules, setRules] = useState<AlertRule[]>(initRules);
  const [activeTab, setActiveTab] = useState<'history' | 'rules'>('history');
  const [showAddRule, setShowAddRule] = useState(false);
  const [newRule, setNewRule] = useState<Partial<AlertRule>>({
    metric: 'soil_moisture',
    operator: 'lt',
    threshold: 20,
    enabled: true,
  });

  function acknowledge(id: string) {
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, acknowledged: true } : a));
  }

  function dismissAlert(id: string) {
    setAlerts(prev => prev.filter(a => a.id !== id));
  }

  function toggleRule(id: string) {
    setRules(prev => prev.map(r => r.id === id ? { ...r, enabled: !r.enabled } : r));
  }

  function deleteRule(id: string) {
    setRules(prev => prev.filter(r => r.id !== id));
  }

  function addRule() {
    if (!newRule.metric || !newRule.operator || newRule.threshold === undefined) return;
    setRules(prev => [...prev, { ...newRule, id: Date.now().toString() } as AlertRule]);
    setShowAddRule(false);
    setNewRule({ metric: 'soil_moisture', operator: 'lt', threshold: 20, enabled: true });
  }

  const unreadCount = alerts.filter(a => !a.acknowledged).length;

  return (
    <div className="space-y-5 pb-20 md:pb-0">
      {/* Tabs */}
      <div className="flex gap-1 bg-accent/50 rounded-xl p-1">
        {[
          { key: 'history', label: `Notifications${unreadCount > 0 ? ` (${unreadCount})` : ''}` },
          { key: 'rules', label: `Alert Rules (${rules.length})` },
        ].map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key as 'history' | 'rules')}
            className={`flex-1 py-2 px-3 rounded-lg text-sm transition-colors ${
              activeTab === key
                ? `${themeClasses.primary} text-white shadow-sm`
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'history' && (
        <div className="space-y-2">
          {unreadCount > 0 && (
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">{unreadCount} unread notification{unreadCount !== 1 ? 's' : ''}</p>
              <button
                onClick={() => setAlerts(prev => prev.map(a => ({ ...a, acknowledged: true })))}
                className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
              >
                Mark all read
              </button>
            </div>
          )}
          {alerts.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <Bell className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="text-sm">No notifications</p>
            </div>
          )}
          {alerts.map(alert => {
            const cfg = alertTypeConfig[alert.type];
            const Icon = cfg.icon;
            return (
              <div
                key={alert.id}
                className={`rounded-xl border p-4 ${!alert.acknowledged ? `${cfg.border} ${cfg.bg}` : 'border-border bg-card opacity-70'}`}
              >
                <div className="flex items-start gap-3">
                  <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${cfg.color}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className={`text-sm font-medium ${alert.acknowledged ? 'text-muted-foreground' : 'text-foreground'}`}>
                        {alert.title}
                      </p>
                      <span className="text-xs text-muted-foreground flex-shrink-0 flex items-center gap-1">
                        <Clock className="w-3 h-3" />{timeAgo(alert.timestamp)}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{alert.message}</p>
                    {!alert.acknowledged && (
                      <div className="flex gap-2 mt-2">
                        <button
                          onClick={() => acknowledge(alert.id)}
                          className="text-xs px-2 py-1 rounded bg-accent hover:bg-accent/80 text-foreground transition-colors"
                        >
                          Acknowledge
                        </button>
                        <button
                          onClick={() => dismissAlert(alert.id)}
                          className="text-xs px-2 py-1 rounded bg-accent hover:bg-accent/80 text-muted-foreground transition-colors"
                        >
                          Dismiss
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activeTab === 'rules' && (
        <div className="space-y-3">
          {/* Add rule button */}
          <button
            onClick={() => setShowAddRule(!showAddRule)}
            className={`w-full py-2.5 rounded-xl text-sm border-2 border-dashed transition-colors flex items-center justify-center gap-2 ${
              showAddRule
                ? 'border-red-300 text-red-500 hover:border-red-400'
                : `${themeClasses.primaryBorder} ${themeClasses.primaryText} hover:bg-green-50 dark:hover:bg-green-950/20`
            }`}
          >
            {showAddRule ? <><XCircle className="w-4 h-4" /> Cancel</> : <><Plus className="w-4 h-4" /> Add Alert Rule</>}
          </button>

          {/* Add rule form */}
          {showAddRule && (
            <div className="bg-card border border-border rounded-xl p-4 space-y-3">
              <h4 className="text-sm font-medium text-foreground">New Alert Rule</h4>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Metric</label>
                  <select
                    value={newRule.metric}
                    onChange={e => setNewRule(p => ({ ...p, metric: e.target.value }))}
                    className="w-full text-sm bg-accent rounded-lg px-2 py-2 text-foreground border border-border focus:outline-none"
                  >
                    {Object.entries(metricLabels).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Operator</label>
                  <select
                    value={newRule.operator}
                    onChange={e => setNewRule(p => ({ ...p, operator: e.target.value as 'gt' | 'lt' | 'eq' }))}
                    className="w-full text-sm bg-accent rounded-lg px-2 py-2 text-foreground border border-border focus:outline-none"
                  >
                    {Object.entries(operatorLabels).map(([k, v]) => (
                      <option key={k} value={k}>{k.toUpperCase()}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Threshold</label>
                  <input
                    type="number"
                    value={newRule.threshold}
                    onChange={e => setNewRule(p => ({ ...p, threshold: Number(e.target.value) }))}
                    className="w-full text-sm bg-accent rounded-lg px-2 py-2 text-foreground border border-border focus:outline-none"
                  />
                </div>
              </div>
              <button
                onClick={addRule}
                className={`w-full py-2 rounded-lg text-sm text-white ${themeClasses.primary} ${themeClasses.primaryHover} transition-colors`}
              >
                Add Rule
              </button>
            </div>
          )}

          {/* Rules list */}
          {rules.map(rule => (
            <div key={rule.id} className={`bg-card border border-border rounded-xl p-4 flex items-center gap-3 ${!rule.enabled ? 'opacity-60' : ''}`}>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-foreground">
                  <span className="font-medium">{metricLabels[rule.metric] || rule.metric}</span>
                  {' '}<span className="text-muted-foreground">{rule.operator.toUpperCase()}</span>
                  {' '}<span className="font-medium">{rule.threshold}</span>
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {operatorLabels[rule.operator]}
                  {rule.last_triggered && ` · Last triggered ${timeAgo(rule.last_triggered)}`}
                </p>
              </div>
              <button
                onClick={() => toggleRule(rule.id)}
                className={`transition-colors ${rule.enabled ? themeClasses.primaryText : 'text-muted-foreground'}`}
              >
                {rule.enabled ? <ToggleRight className="w-6 h-6" /> : <ToggleLeft className="w-6 h-6" />}
              </button>
              <button
                onClick={() => deleteRule(rule.id)}
                className="text-muted-foreground hover:text-red-500 transition-colors p-1"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
