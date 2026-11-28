import { metrics } from "@opentelemetry/api"
import { OTLPMetricExporter } from "@opentelemetry/exporter-metrics-otlp-http"
import { resourceFromAttributes } from "@opentelemetry/resources"
import {
  MeterProvider,
  PeriodicExportingMetricReader,
} from "@opentelemetry/sdk-metrics"

type Labels = Record<string, string | number | boolean>

// Starts exporting metrics to an OpenTelemetry endpoint. Without an endpoint
// the metric calls do nothing. Returns the function that flushes and stops.
export function startMetrics(opts: {
  app: string
  endpoint?: string
}) {
  histograms.clear()
  if (!opts.endpoint) return async () => {}
  const provider = new MeterProvider({
    resource: resourceFromAttributes({
      "service.name": opts.app,
    }),
    readers: [
      new PeriodicExportingMetricReader({
        exporter: new OTLPMetricExporter({
          url: new URL("/v1/metrics", opts.endpoint).href,
        }),
        exportIntervalMillis: 15_000,
      }),
    ],
  })
  metrics.setGlobalMeterProvider(provider)
  return () => provider.shutdown()
}

const histograms = new Map<
  string,
  ReturnType<
    ReturnType<typeof metrics.getMeter>["createHistogram"]
  >
>()

// One observation of a signal (a duration, a count of one). Labels name
// reason codes and outcomes, never content or ids of people.
export function recordMetric(
  name: string,
  value: number,
  labels: Labels = {}
) {
  let histogram = histograms.get(name)
  if (!histogram) {
    histogram = metrics
      .getMeter("platform")
      .createHistogram(name)
    histograms.set(name, histogram)
  }
  histogram.record(value, labels)
}
