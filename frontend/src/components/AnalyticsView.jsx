import React, { useState, useEffect } from 'react';
import CompletionTrendChart from './CompletionTrendChart';
import WorkloadDistribution from './WorkloadDistribution';
import VelocityChart from './VelocityChart';
import { BarChart3, LineChart, TrendingUp, RefreshCw, AlertCircle } from 'lucide-react';

export default function AnalyticsView({ token }) {
  const [completionTrend, setCompletionTrend] = useState([]);
  const [workload, setWorkload] = useState([]);
  const [velocity, setVelocity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAnalytics = async () => {
    setLoading(true);
    setError('');
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      
      const [trendRes, workloadRes, velocityRes] = await Promise.all([
        fetch('http://localhost:8000/analytics/completion-trend', { headers }),
        fetch('http://localhost:8000/analytics/workload', { headers }),
        fetch('http://localhost:8000/analytics/velocity', { headers })
      ]);

      if (!trendRes.ok || !workloadRes.ok || !velocityRes.ok) {
        throw new Error('Failed to fetch analytics metrics');
      }

      const [trendData, workloadData, velocityData] = await Promise.all([
        trendRes.json(),
        workloadRes.json(),
        velocityRes.json()
      ]);

      setCompletionTrend(trendData);
      setWorkload(workloadData);
      setVelocity(velocityData);
    } catch (err) {
      console.error(err);
      setError('Failed to load chart metrics from backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [token]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-medium text-txt-muted">Analyzing board metrics...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-3 text-danger border border-dashed border-danger/30 bg-danger/5 rounded-kanban p-8 max-w-lg mx-auto">
        <AlertCircle className="w-10 h-10" />
        <p className="font-bold text-base">Analytics Error</p>
        <p className="text-xs text-center">{error}</p>
        <button
          onClick={fetchAnalytics}
          className="mt-2 flex items-center gap-1.5 px-4 py-2 bg-danger text-white rounded-kanban text-xs font-semibold hover:bg-danger-dark transition-all"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Retry</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Title */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-txt-light dark:text-txt-dark">Performance Analytics</h2>
          <p className="text-xs text-txt-muted dark:text-txt-mutedDark">Visual summary of team output and activity</p>
        </div>
        <button
          onClick={fetchAnalytics}
          className="p-2 border border-border-light dark:border-border-dark text-txt-muted hover:text-txt-light dark:hover:text-txt-dark rounded-kanban hover:bg-slate-100 dark:hover:bg-slate-800 transition-all text-xs flex items-center gap-1.5"
          title="Refresh metrics"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Grid container */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Completion Trend */}
        <div className="p-6 bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-kanban shadow-sm">
          <div className="flex items-center gap-2 mb-4 border-b border-border-light/40 dark:border-border-dark/40 pb-3">
            <LineChart className="w-5 h-5 text-success" />
            <h3 className="font-bold text-sm text-txt-light dark:text-txt-dark">Completed Tasks Over Time</h3>
          </div>
          <CompletionTrendChart data={completionTrend} />
        </div>

        {/* Workload Distribution */}
        <div className="p-6 bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-kanban shadow-sm">
          <div className="flex items-center gap-2 mb-4 border-b border-border-light/40 dark:border-border-dark/40 pb-3">
            <BarChart3 className="w-5 h-5 text-primary" />
            <h3 className="font-bold text-sm text-txt-light dark:text-txt-dark">Tasks Per Team Member</h3>
          </div>
          <WorkloadDistribution data={workload} />
        </div>

        {/* Velocity Chart */}
        <div className="lg:col-span-2 p-6 bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-kanban shadow-sm">
          <div className="flex items-center gap-2 mb-4 border-b border-border-light/40 dark:border-border-dark/40 pb-3">
            <TrendingUp className="w-5 h-5 text-indigo-500" />
            <h3 className="font-bold text-sm text-txt-light dark:text-txt-dark">Weekly Task Completion (Velocity)</h3>
          </div>
          <VelocityChart data={velocity} />
        </div>

      </div>
    </div>
  );
}
