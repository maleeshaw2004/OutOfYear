import { lazy, Suspense } from "react";

const Analytics = lazy(() => import("./AdminAnalytics"));
const Monitoring = lazy(() => import("./AdminMonitoring"));

export function AdminAnalyticsPage() {
  return <Suspense fallback={<p className="fx-content" role="status">Loading analytics…</p>}>
    <Analytics />
  </Suspense>;
}

export function AdminMonitoringPage({ section }) {
  return <Suspense fallback={<p className="fx-content" role="status">Loading records…</p>}>
    <Monitoring section={section} />
  </Suspense>;
}
