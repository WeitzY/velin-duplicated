import { NextResponse } from 'next/server'
import { createServiceRoleClient } from '@/lib/supabase/server'
import type {
  SystemHealth,
  DatabaseHealthCheck,
  SecurityHealthCheck,
  RealtimeHealthCheck,
  ChatHealthCheck,
  HealthStatus,
  HealthThresholds
} from '@/lib/types/health'

const THRESHOLDS: HealthThresholds = {
  healthy: 500,
  degraded: 2000
}

function getHealthStatus(latency: number): HealthStatus {
  if (latency < THRESHOLDS.healthy) return 'healthy'
  if (latency < THRESHOLDS.degraded) return 'degraded'
  return 'down'
}

function getOverallStatus(checks: {
  database: HealthStatus
  security: HealthStatus
  realtime: HealthStatus
  chat: HealthStatus
}): HealthStatus {
  // If any critical system is down, overall is down
  if (checks.database === 'down' || checks.security === 'down') return 'down'
  
  // If any system is degraded, overall is degraded
  if (
    checks.database === 'degraded' ||
    checks.security === 'degraded' ||
    checks.realtime === 'degraded' ||
    checks.chat === 'degraded'
  ) {
    return 'degraded'
  }
  
  return 'healthy'
}

export async function GET() {
  try {
    // Use service-role client so RPCs granted to service_role can run server-side
    const supabase = createServiceRoleClient()
    // Narrow-typed helper to call custom RPCs that aren't present in generated types
    const rpc = async <T>(fn: string, args?: Record<string, unknown>) => {
      return (supabase as unknown as { rpc: (f: string, a?: Record<string, unknown>) => Promise<{ data: T; error: { message?: string } | null }> }).rpc(fn, args)
    }
    const timestamp = new Date().toISOString()

    // ============================================
    // 1. DATABASE HEALTH CHECK
    // ============================================
    let databaseHealth: DatabaseHealthCheck
    try {
      const dbStart = Date.now()
      const { data, error } = await rpc<boolean>('health_probe_db')
      const dbLatency = Date.now() - dbStart

      if (error || !data) {
        throw new Error(error?.message || 'Database probe failed')
      }

      const status = getHealthStatus(dbLatency)
      databaseHealth = {
        type: 'database',
        status,
        message:
          status === 'healthy'
            ? 'Database operational'
            : status === 'degraded'
              ? 'Database responding slowly'
              : 'Database unreachable',
        latency: dbLatency,
        canQuery: true,
        timestamp
      }
    } catch (error) {
      databaseHealth = {
        type: 'database',
        status: 'down',
        message: error instanceof Error ? error.message : 'Database check failed',
        canQuery: false,
        timestamp
      }
    }

    // ============================================
    // 2. SECURITY HEALTH CHECK (RLS & PII)
    // ============================================
    let securityHealth: SecurityHealthCheck
    try {
      const secStart = Date.now()

      // Check RLS status on critical tables
      const criticalTables = ['staff_notes', 'hotel_staff', 'hotels', 'chat_messages']
      const { data: rlsData, error: rlsError } = await rpc<Array<{ table_name: string; enabled: boolean }>>('health_rls_flags', {
        tables: criticalTables
      })

      // Check for exposed PII in public views
      const piiColumns = ['guest_display_name', 'email', 'phone', 'room_number']
      const { data: piiData, error: piiError } = await rpc<Array<{ view_name: string; column_name: string }>>('health_public_pii_columns', {
        pii_cols: piiColumns
      })

      const secLatency = Date.now() - secStart

      if (rlsError || piiError) {
        throw new Error(rlsError?.message || piiError?.message || 'Security check failed')
      }

      const rlsResults = rlsData || []
      const piiResults = piiData || []

      const allRlsEnabled = rlsResults.every((t) => t.enabled)
      const hasPiiExposure = piiResults.length > 0

      let status: HealthStatus = 'healthy'
      let message = 'All security measures active'

      if (!allRlsEnabled || hasPiiExposure) {
        status = 'down'
        message = 'Security vulnerabilities detected'
        if (!allRlsEnabled) message += ': RLS disabled on some tables'
        if (hasPiiExposure) message += ': PII exposed in public views'
      }

      securityHealth = {
        type: 'security',
        status,
        message,
        latency: secLatency,
        rlsEnabled: allRlsEnabled,
        piiExposed: hasPiiExposure,
        tables: rlsResults.map((t) => ({
          table: t.table_name,
          rlsEnabled: t.enabled
        })),
        exposedPii: piiResults.map((p) => ({
          view: p.view_name,
          column: p.column_name
        })),
        timestamp
      }
    } catch (error) {
      securityHealth = {
        type: 'security',
        status: 'down',
        message: error instanceof Error ? error.message : 'Security check failed',
        rlsEnabled: false,
        piiExposed: true,
        tables: [],
        exposedPii: [],
        timestamp
      }
    }

    // ============================================
    // 3. REALTIME HEALTH CHECK
    // ============================================
    let realtimeHealth: RealtimeHealthCheck
    try {
      const rtStart = Date.now()

      // Check realtime status on critical tables
      const realtimeTables = ['staff_notes']
      const { data: rtData, error: rtError } = await rpc<Array<{ table_name: string; is_in_publication: boolean }>>('health_realtime_status', {
        tables: realtimeTables
      })

      const rtLatency = Date.now() - rtStart

      if (rtError) {
        throw new Error(rtError.message || 'Realtime check failed')
      }

      const rtResults = rtData || []
      const allRealtimeEnabled = rtResults.every((t) => t.is_in_publication)

      const status: HealthStatus = allRealtimeEnabled ? 'healthy' : 'degraded'
      const message = allRealtimeEnabled
        ? 'Live Dashboard updates active'
        : 'Live Dashboard updates are not enabled on all tables'

      realtimeHealth = {
        type: 'realtime',
        status,
        message,
        latency: rtLatency,
        isConnected: allRealtimeEnabled,
        tables: rtResults.map((t) => ({
          table: t.table_name,
          enabled: t.is_in_publication
        })),
        timestamp
      }
    } catch (error) {
      realtimeHealth = {
        type: 'realtime',
        status: 'degraded',
        message: error instanceof Error ? error.message : 'Realtime check failed',
        isConnected: false,
        tables: [],
        timestamp
      }
    }

    // ============================================
    // 4. CHAT SYSTEM HEALTH CHECK
    // ============================================
    // Ping the chat-handler endpoint if it exists
    let chatHealth: ChatHealthCheck
    try {
      const chatStart = Date.now()
      
      // Try to ping the chat-handler endpoint
      const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
      const response = await fetch(`${baseUrl}/api/chat-handler/ping`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(5000), // 5 second timeout
      })
      
      const chatLatency = Date.now() - chatStart

      if (!response.ok) {
        throw new Error(`Chat endpoint returned ${response.status}`)
      }

      const status = getHealthStatus(chatLatency)
      chatHealth = {
        type: 'chat',
        status,
        message:
          status === 'healthy'
            ? 'Chat system operational'
            : status === 'degraded'
              ? 'Chat system responding slowly'
              : 'Chat system unreachable',
        latency: chatLatency,
        endpoint: '/api/chat-handler',
        timestamp
      }
    } catch (error) {
      // If chat endpoint doesn't exist yet, return as healthy (not configured yet)
      const errorMsg = error instanceof Error ? error.message : 'Chat check failed'
      const isNotFound = errorMsg.includes('404') || errorMsg.includes('ECONNREFUSED')
      
      chatHealth = {
        type: 'chat',
        status: isNotFound ? 'healthy' : 'down',
        message: isNotFound ? 'Chat system not configured' : errorMsg,
        endpoint: '/api/chat-handler',
        timestamp
      }
    }

    // ============================================
    // OVERALL STATUS
    // ============================================
    const overall = getOverallStatus({
      database: databaseHealth.status,
      security: securityHealth.status,
      realtime: realtimeHealth.status,
      chat: chatHealth.status
    })

    const systemHealth: SystemHealth = {
      database: databaseHealth,
      security: securityHealth,
      realtime: realtimeHealth,
      chat: chatHealth,
      overall,
      lastCheck: timestamp
    }

    return NextResponse.json(systemHealth)
  } catch (error) {
    console.error('Health check error:', error)
    return NextResponse.json(
      {
        error: 'Health check failed',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

