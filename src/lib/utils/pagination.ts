import { useMemo } from 'react'

/**
 * Pagination utility functions
 */

export interface PaginationOptions {
  currentPage: number
  itemsPerPage: number
}

export interface PaginationResult<T> {
  items: T[]
  totalPages: number
  startIndex: number
  endIndex: number
}

/**
 * Paginate an array of items
 */
export function paginateItems<T>(
  items: T[],
  options: PaginationOptions
): PaginationResult<T> {
  const { currentPage, itemsPerPage } = options
  
  if (items.length === 0) {
    return {
      items: [],
      totalPages: 0,
      startIndex: 0,
      endIndex: 0,
    }
  }
  
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const paginatedItems = items.slice(startIndex, endIndex)
  const totalPages = Math.ceil(items.length / itemsPerPage)
  
  return {
    items: paginatedItems,
    totalPages,
    startIndex,
    endIndex,
  }
}

/**
 * Hook for pagination logic with auto-adjustment
 */
export function usePagination<T>(
  items: T[],
  currentPage: number,
  itemsPerPage: number
) {
  return useMemo(() => {
    return paginateItems(items, { currentPage, itemsPerPage })
  }, [items, currentPage, itemsPerPage])
}

