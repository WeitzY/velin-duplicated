import { createStore } from 'zustand/vanilla'
import type { ViewMode } from '@/components/dashboard/filters/view-mode-selector'

export type SortDirection = 'asc' | 'desc'

export type DashboardState = {
  viewMode: ViewMode
  searchTerm: string
  sortDirection: SortDirection
  departmentFilter: string
  currentPage: number
}

export type DashboardActions = {
  setViewMode: (viewMode: ViewMode) => void
  setSearchTerm: (searchTerm: string) => void
  setSortDirection: (sortDirection: SortDirection) => void
  setDepartmentFilter: (departmentFilter: string) => void
  setCurrentPage: (currentPage: number) => void
  resetFilters: () => void
}

export type DashboardStore = DashboardState & DashboardActions

export const defaultInitState: DashboardState = {
  viewMode: 'active',
  searchTerm: '',
  sortDirection: 'desc',
  departmentFilter: 'all',
  currentPage: 1,
}

export const createDashboardStore = (
  initState: DashboardState = defaultInitState,
) => {
  return createStore<DashboardStore>()((set) => ({
    ...initState,
    setViewMode: (viewMode) => set({ viewMode, searchTerm: '', currentPage: 1 }),
    setSearchTerm: (searchTerm) => set({ searchTerm, currentPage: 1 }),
    setSortDirection: (sortDirection) => set({ sortDirection }),
    setDepartmentFilter: (departmentFilter) => set({ departmentFilter, currentPage: 1 }),
    setCurrentPage: (currentPage) => set({ currentPage }),
    resetFilters: () => set(defaultInitState),
  }))
}

