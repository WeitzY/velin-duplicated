// Health monitoring types for the Velin Staff Dashboard

export type HealthStatus = 'healthy' | 'degraded' | 'down'

export interface HealthCheckResult {
  status: HealthStatus
  message: string
  latency?: number
  timestamp: string
}

export interface DatabaseHealthCheck extends HealthCheckResult {
  type: 'database'
  canQuery: boolean
}

export interface SecurityHealthCheck extends HealthCheckResult {
  type: 'security'
  rlsEnabled: boolean
  piiExposed: boolean
  tables: Array<{ table: string; rlsEnabled: boolean }>
  exposedPii: Array<{ view: string; column: string }>
}

export interface RealtimeHealthCheck extends HealthCheckResult {
  type: 'realtime'
  isConnected: boolean
  tables: Array<{ table: string; enabled: boolean }>
  lastUpdate?: string
}

export interface ChatHealthCheck extends HealthCheckResult {
  type: 'chat'
  endpoint: string
}

export interface SystemHealth {
  database: DatabaseHealthCheck
  security: SecurityHealthCheck
  realtime: RealtimeHealthCheck
  chat: ChatHealthCheck
  overall: HealthStatus
  lastCheck: string
}

export interface HealthThresholds {
  healthy: number // < 250ms
  degraded: number // < 1000ms
  // anything above is considered down
}

export const DEFAULT_HEALTH_THRESHOLDS: HealthThresholds = {
  healthy: 250,
  degraded: 1000
}

