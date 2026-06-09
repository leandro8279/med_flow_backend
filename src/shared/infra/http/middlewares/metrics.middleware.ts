import type { Request, Response, NextFunction } from 'express';

interface MetricCounter {
  [key: string]: number;
}

interface MetricHistogram {
  buckets: Record<string, number>;
  sum: number;
  count: number;
}

const counters: MetricCounter = {
  http_requests_total: 0,
  http_errors_total: 0,
  auth_login_total: 0,
  auth_login_failed_total: 0,
  appointments_created_total: 0,
  appointments_cancelled_total: 0,
  patients_created_total: 0,
  dispensations_total: 0,
  exam_orders_total: 0,
  critical_exam_results_total: 0,
};

const labeledCounters: Record<string, MetricCounter> = {
  http_requests_by_method: {},
  http_requests_by_status: {},
  http_requests_by_route: {},
};

const histograms: Record<string, MetricHistogram> = {
  http_request_duration_ms: {
    buckets: { '10': 0, '50': 0, '100': 0, '250': 0, '500': 0, '1000': 0, '+Inf': 0 },
    sum: 0,
    count: 0,
  },
};

const gauges: MetricCounter = {
  nodejs_heap_used_bytes: 0,
  nodejs_heap_total_bytes: 0,
  nodejs_external_bytes: 0,
  process_uptime_seconds: 0,
};

function recordDuration(ms: number): void {
  const hist = histograms['http_request_duration_ms']!;
  hist.sum += ms;
  hist.count++;
  for (const bucket of [10, 50, 100, 250, 500, 1000]) {
    if (ms <= bucket) hist.buckets[bucket.toString()]!++;
  }
  hist.buckets['+Inf']!++;
}

export function incrementCounter(name: keyof typeof counters): void {
  if (name in counters) counters[name]++;
}

export function metricsMiddleware(req: Request, res: Response, next: NextFunction): void {
  const start = Date.now();

  res.on('finish', () => {
    const durationMs = Date.now() - start;
    const route = req.route?.path ?? req.path ?? 'unknown';
    const method = req.method;
    const status = String(res.statusCode);

    counters['http_requests_total']!++;
    if (res.statusCode >= 400) counters['http_errors_total']!++;

    labeledCounters['http_requests_by_method']![method] =
      (labeledCounters['http_requests_by_method']![method] ?? 0) + 1;
    labeledCounters['http_requests_by_status']![status] =
      (labeledCounters['http_requests_by_status']![status] ?? 0) + 1;
    labeledCounters['http_requests_by_route']![route] = (labeledCounters['http_requests_by_route']![route] ?? 0) + 1;

    recordDuration(durationMs);
  });

  next();
}

function formatPrometheus(): string {
  const mem = process.memoryUsage();
  gauges['nodejs_heap_used_bytes'] = mem.heapUsed;
  gauges['nodejs_heap_total_bytes'] = mem.heapTotal;
  gauges['nodejs_external_bytes'] = mem.external;
  gauges['process_uptime_seconds'] = Math.floor(process.uptime());

  const lines: string[] = [
    '# HELP process_uptime_seconds Process uptime in seconds',
    '# TYPE process_uptime_seconds gauge',
    `process_uptime_seconds ${gauges['process_uptime_seconds']}`,
    '',
    '# HELP nodejs_heap_used_bytes Heap used bytes',
    '# TYPE nodejs_heap_used_bytes gauge',
    `nodejs_heap_used_bytes ${gauges['nodejs_heap_used_bytes']}`,
    '',
    '# HELP nodejs_heap_total_bytes Heap total bytes',
    '# TYPE nodejs_heap_total_bytes gauge',
    `nodejs_heap_total_bytes ${gauges['nodejs_heap_total_bytes']}`,
    '',
    '# HELP http_requests_total Total HTTP requests',
    '# TYPE http_requests_total counter',
    `http_requests_total ${counters['http_requests_total']}`,
    '',
    '# HELP http_errors_total Total HTTP error responses (4xx+5xx)',
    '# TYPE http_errors_total counter',
    `http_errors_total ${counters['http_errors_total']}`,
    '',
    '# HELP http_requests_by_status Requests grouped by HTTP status code',
    '# TYPE http_requests_by_status counter',
    ...Object.entries(labeledCounters['http_requests_by_status'] ?? {}).map(
      ([code, count]) => `http_requests_by_status{status="${code}"} ${count}`,
    ),
    '',
    '# HELP http_requests_by_method Requests grouped by HTTP method',
    '# TYPE http_requests_by_method counter',
    ...Object.entries(labeledCounters['http_requests_by_method'] ?? {}).map(
      ([method, count]) => `http_requests_by_method{method="${method}"} ${count}`,
    ),
    '',
    '# HELP http_request_duration_ms HTTP request duration histogram',
    '# TYPE http_request_duration_ms histogram',
    ...Object.entries(histograms['http_request_duration_ms']!.buckets).map(
      ([le, count]) => `http_request_duration_ms_bucket{le="${le}"} ${count}`,
    ),
    `http_request_duration_ms_sum ${histograms['http_request_duration_ms']!.sum}`,
    `http_request_duration_ms_count ${histograms['http_request_duration_ms']!.count}`,
    '',
    '# HELP auth_login_total Total login attempts',
    '# TYPE auth_login_total counter',
    `auth_login_total ${counters['auth_login_total']}`,
    '',
    '# HELP auth_login_failed_total Total failed login attempts',
    '# TYPE auth_login_failed_total counter',
    `auth_login_failed_total ${counters['auth_login_failed_total']}`,
    '',
    '# HELP appointments_created_total Total appointments created',
    '# TYPE appointments_created_total counter',
    `appointments_created_total ${counters['appointments_created_total']}`,
    '',
    '# HELP patients_created_total Total patients registered',
    '# TYPE patients_created_total counter',
    `patients_created_total ${counters['patients_created_total']}`,
    '',
    '# HELP dispensations_total Total medication dispensations',
    '# TYPE dispensations_total counter',
    `dispensations_total ${counters['dispensations_total']}`,
    '',
    '# HELP critical_exam_results_total Total critical exam results flagged',
    '# TYPE critical_exam_results_total counter',
    `critical_exam_results_total ${counters['critical_exam_results_total']}`,
  ];

  return lines.join('\n') + '\n';
}

export function metricsHandler(_req: Request, res: Response): void {
  res.setHeader('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
  res.status(200).send(formatPrometheus());
}
