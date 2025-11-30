"use client"

import { useMemo } from "react"

import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { cn } from "@/lib/utils"

type PaginationSegment = number | "left-ellipsis" | "right-ellipsis"

interface PaginationControlsProps {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
  totalItems?: number
  pageSize?: number
  className?: string
}

export function PaginationControls({
  currentPage,
  totalPages,
  onPageChange,
  className,
}: PaginationControlsProps) {
  const paginationRange = useMemo<PaginationSegment[]>(() => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, index) => index + 1)
    }

    const range: PaginationSegment[] = [1]
    const start = Math.max(2, currentPage - 1)
    const end = Math.min(totalPages - 1, currentPage + 1)

    if (start > 2) {
      range.push("left-ellipsis")
    }

    for (let page = start; page <= end; page++) {
      range.push(page)
    }

    if (end < totalPages - 1) {
      range.push("right-ellipsis")
    }

    range.push(totalPages)
    return range
  }, [currentPage, totalPages])

  if (totalPages <= 1) {
    return null
  }

  const handlePageChange = (page: number) => {
    if (page < 1 || page > totalPages || page === currentPage) {
      return
    }
    onPageChange(page)
  }

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 sm:gap-4 py-4 sm:py-6",
        className,
      )}
    >
      <Pagination className="w-full justify-center">
        <PaginationContent className="gap-1 sm:gap-2">
          <PaginationItem>
            <PaginationPrevious
              className={cn(
                "cursor-pointer select-none transition-all duration-200 hover:bg-accent hover:text-accent-foreground h-8 w-8 sm:h-10 sm:w-10 text-xs sm:text-sm",
                currentPage === 1 && "pointer-events-none opacity-50"
              )}
              onClick={() => handlePageChange(currentPage - 1)}
            />
          </PaginationItem>
          
          {paginationRange.map((segment, index) => {
            if (segment === "left-ellipsis" || segment === "right-ellipsis") {
              return (
                <PaginationItem key={`${segment}-${index}`}>
                  <PaginationEllipsis className="h-8 w-8 sm:h-10 sm:w-10" />
                </PaginationItem>
              )
            }

            return (
              <PaginationItem key={segment}>
                <PaginationLink
                  className={cn(
                    "cursor-pointer select-none transition-all duration-200 h-8 w-8 sm:h-10 sm:w-10 text-xs sm:text-sm",
                    segment === currentPage 
                      ? "bg-primary text-primary-foreground shadow-md scale-105 font-semibold" 
                      : "hover:bg-accent hover:text-accent-foreground"
                  )}
                  isActive={segment === currentPage}
                  onClick={() => handlePageChange(segment)}
                >
                  {segment}
                </PaginationLink>
              </PaginationItem>
            )
          })}
          
          <PaginationItem>
            <PaginationNext
              className={cn(
                "cursor-pointer select-none transition-all duration-200 hover:bg-accent hover:text-accent-foreground h-8 w-8 sm:h-10 sm:w-10 text-xs sm:text-sm",
                currentPage === totalPages && "pointer-events-none opacity-50"
              )}
              onClick={() => handlePageChange(currentPage + 1)}
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  )
}
