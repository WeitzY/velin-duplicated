'use client'

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { PaginationControls } from '@/components/ui/pagination-controls'
import { Building2, User, Clock, ArrowUp, ArrowDown, MessageSquare, MapPin, Settings2 } from 'lucide-react'
import { RequestsTableRowComponent } from './requests-table-row'
import { RequestCard } from './request-card'
import type { StaffNote } from '@/lib/types/requests'

type SortDirection = 'asc' | 'desc'

export interface RequestsTableRow {
  id: string
  room: string
  title: string
  status: 'pending' | 'completed' | 'cancelled'
  created_at: string
  fulfilled_at: string | null
  guest_name?: string
  completedAt?: string
  department?: string
  created_by_name?: string
  priority?: string
  fulfilled_by_name?: string
  edited_at?: string
  edited_by_name?: string
  fullRequest?: StaffNote // Full StaffNote object passed from parent
}

interface RequestsTableProps {
  requests: RequestsTableRow[]
  isHistoryMode: boolean
  viewMode?: 'active' | 'history' | 'scheduled' | 'recurring'
  sortDirection: SortDirection
  onSort: () => void
  onStatusUpdate: (requestId: string, newStatus: string) => void
  onReactivate?: (requestId: string) => void
  currentPage: number
  onPageChange: (page: number) => void
  pageSize: number
  totalItems: number
  hotelTimezone?: string
}

const getSortIcon = (sortDirection: SortDirection) => {
  return sortDirection === 'asc'
    ? <ArrowUp className="h-4 w-4 text-foreground" />
    : <ArrowDown className="h-4 w-4 text-foreground" />
}

export function RequestsTable({
  requests,
  isHistoryMode,
  viewMode = 'active',
  sortDirection,
  onSort,
  onStatusUpdate,
  onReactivate,
  currentPage,
  onPageChange,
  pageSize,
  totalItems,
  hotelTimezone = 'UTC'
}: RequestsTableProps) {
  const isScheduledView = viewMode === 'scheduled'

  return (
    <div className="space-y-4">
      {/* Mobile & Tablet Card View */}
      <div className="block xl:hidden space-y-3">
        {requests.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center px-4">
            <div className="h-12 w-12 rounded-full bg-muted/50 flex items-center justify-center mb-4">
              <MessageSquare className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="text-base sm:text-lg font-medium text-foreground mb-1">
              No requests found
            </h3>
            <p className="text-muted-foreground text-sm max-w-sm">
              {isHistoryMode
                ? 'No completed or cancelled requests found'
                : 'New guest requests will appear here in real-time'
              }
            </p>
          </div>
        ) : (
          requests.map((request) => (
            <RequestCard
              key={request.id}
              request={request}
              isHistoryMode={isHistoryMode}
              viewMode={viewMode}
              onStatusUpdate={onStatusUpdate}
              onReactivate={onReactivate}
              hotelTimezone={hotelTimezone}
            />
          ))
        )}
      </div>

      {/* Desktop Table View */}
      <div className="hidden xl:block w-full overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="border-b border-border/40 hover:bg-transparent">
              <TableHead className="font-semibold w-[100px] pl-4 xl:pl-6">
                <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
                  <Building2 className="h-3.5 w-3.5" />
                  <span>Room</span>
                </div>
              </TableHead>
              <TableHead className="font-semibold w-[200px]">
                <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
                  <User className="h-3.5 w-3.5" />
                  Guest
                </div>
              </TableHead>
              <TableHead className="font-semibold w-[140px]">
                <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" />
                  Department
                </div>
              </TableHead>
              <TableHead className="font-semibold">
                <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
                  <MessageSquare className="h-3.5 w-3.5" />
                  Message
                </div>
              </TableHead>
              <TableHead
                className="font-semibold w-[140px] text-right cursor-pointer hover:text-foreground transition-colors"
                onClick={onSort}
              >
                <div className="flex items-center justify-end gap-2 text-xs uppercase tracking-wider text-muted-foreground hover:text-foreground">
                  <Clock className="h-3.5 w-3.5" />
                  <span>
                    {isHistoryMode ? 'Completed' : isScheduledView ? 'Scheduled' : viewMode === 'recurring' ? 'Recurring' : 'Received'}
                  </span>
                  {getSortIcon(sortDirection)}
                </div>
              </TableHead>
              <TableHead className="w-[140px] font-semibold text-center pr-4 xl:pr-6">
                <div className="flex items-center justify-end gap-2 text-xs uppercase tracking-wider text-muted-foreground">
                  <Settings2 className="h-3.5 w-3.5" />
                  <span>Actions</span>
                </div>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {requests.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={6}
                  className="h-48 text-center px-4"
                >
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <div className="h-12 w-12 rounded-full bg-muted/50 flex items-center justify-center mb-4">
                      <MessageSquare className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <h3 className="text-lg font-medium text-foreground mb-1">
                      No requests found
                    </h3>
                    <p className="text-muted-foreground text-sm max-w-sm">
                      {isHistoryMode
                        ? 'No completed or cancelled requests found'
                        : 'New guest requests will appear here in real-time'
                      }
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              requests.map((request) => (
                <RequestsTableRowComponent
                  key={request.id}
                  request={request}
                  isHistoryMode={isHistoryMode}
                  viewMode={viewMode}
                  onStatusUpdate={onStatusUpdate}
                  onReactivate={onReactivate}
                  hotelTimezone={hotelTimezone}
                />
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <PaginationControls
        currentPage={totalItems === 0 ? 1 : currentPage}
        totalPages={totalItems === 0 ? 1 : Math.ceil(totalItems / pageSize)}
        totalItems={totalItems}
        onPageChange={onPageChange}
        pageSize={pageSize}
      />
    </div>
  )
}
