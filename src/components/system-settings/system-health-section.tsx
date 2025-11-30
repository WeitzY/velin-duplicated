'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Database, MessageCircle, Shield, Activity, RefreshCw, Radio } from 'lucide-react'
import { useHealthMonitor } from '@/hooks/useHealthMonitor'
import type { HealthStatus } from '@/lib/types/health'
import { cn } from '@/lib/utils'
import { formatInHotelTimezone } from '@/lib/utils/timezone'

interface StatusDisplayProps {
  status: HealthStatus
  latency?: number
}

function StatusDisplay({ status, latency }: StatusDisplayProps) {
  const statusConfig = {
    healthy: {
      text: 'Healthy',
      className: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 border-emerald-100 dark:border-emerald-500/20',
      pulseColor: 'bg-emerald-500'
    },
    degraded: {
      text: 'Degraded',
      className: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border-amber-100 dark:border-amber-500/20',
      pulseColor: 'bg-amber-500'
    },
    down: {
      text: 'Down',
      className: 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border-red-100 dark:border-red-500/20',
      pulseColor: 'bg-red-500'
    }
  }

  const config = statusConfig[status]
  
  return (
    <div className={cn("flex items-center gap-2 px-2.5 py-1 rounded-full border text-xs font-medium", config.className)}>
      <span className="relative flex h-2 w-2">
        <span className={cn("animate-ping absolute inline-flex h-full w-full rounded-full opacity-75", config.pulseColor)}></span>
        <span className={cn("relative inline-flex rounded-full h-2 w-2", config.pulseColor)}></span>
      </span>
      <span>{config.text}</span>
      {latency !== undefined && (
        <span className="opacity-70 border-l border-current/20 pl-2 ml-1">
          {latency}ms
        </span>
      )}
    </div>
  )
}

interface HealthCardProps {
  title: string
  icon: React.ElementType
  status: HealthStatus
  latency?: number
  description: string
}

function HealthCard({ title, icon: Icon, status, latency, description }: HealthCardProps) {
  return (
    <div className="p-4 rounded-xl bg-card/50 border border-border/50 flex flex-col gap-3 hover:bg-card/80 transition-colors">
      <div className="flex items-start justify-between">
        <div className="p-2 rounded-lg bg-background/80 border border-border/50">
          <Icon className="h-5 w-5 text-muted-foreground" />
        </div>
        <StatusDisplay status={status} latency={latency} />
      </div>
      <div>
        <h4 className="font-medium text-sm text-foreground">{title}</h4>
        <p className="text-xs text-muted-foreground mt-1">{description}</p>
      </div>
    </div>
  )
}

interface HotelStatusSectionProps {
  hotelTimezone: string
}

export function HotelStatusSection({ hotelTimezone }: HotelStatusSectionProps) {
  const { health, error, isLoading, refresh } = useHealthMonitor()

  return (
    <Card className="rounded-2xl border-0 shadow-sm bg-transparent backdrop-blur mt-8">
      <CardHeader className="px-0 sm:px-0 pb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-primary/10 flex items-center justify-center">
              <Activity className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-xl font-semibold">System Health</CardTitle>
              {health && (
                <p className="text-xs text-muted-foreground mt-1 font-medium">
                  Last checked:{' '}
                  {formatInHotelTimezone(health.lastCheck, hotelTimezone, {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}
                </p>
              )}
            </div>
          </div>
          <Button
            onClick={refresh}
            variant="outline"
            size="sm"
            className="h-10 rounded-xl gap-2 font-medium bg-background/50 hover:bg-background border-border/50"
            title="Refresh health status"
          >
            <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
            <span className="hidden sm:inline">Refresh Status</span>
          </Button>
        </div>
      </CardHeader>
      
      <CardContent className="px-0 sm:px-0">
        {error ? (
          <div className="p-8 rounded-2xl border border-destructive/20 bg-destructive/5 text-center">
            <div className="flex justify-center mb-3">
              <div className="h-12 w-12 rounded-full bg-destructive/10 flex items-center justify-center text-destructive">
                <Activity className="h-6 w-6" />
              </div>
            </div>
            <h3 className="font-semibold text-destructive mb-1">Health Check Failed</h3>
            <p className="text-sm text-muted-foreground">Unable to retrieve system status. Please try again.</p>
          </div>
        ) : health ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <HealthCard
              title="Database"
              icon={Database}
              status={health.database.status}
              description="Core data storage connectivity"
            />
            
            <HealthCard
              title="Chat System"
              icon={MessageCircle}
              status={health.chat.status}
              latency={health.chat.latency}
              description="Real-time messaging service"
            />
            
            <HealthCard
              title="Security"
              icon={Shield}
              status={health.security.status}
              description="Authentication & authorization"
            />
            
            <HealthCard
              title="Live Dashboard"
              icon={Radio}
              status={health.realtime.status}
              description="WebSocket event stream"
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-32 rounded-xl bg-muted/20 animate-pulse" />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
