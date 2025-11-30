'use client'

import { type ReactNode, createContext, useRef, useContext } from 'react'
import { useStore } from 'zustand'

import {
  type DashboardStore,
  createDashboardStore,
  defaultInitState as defaultDashboardState,
} from '@/store/dashboard-store'
import {
  type UIStore,
  createUIStore,
  defaultInitState as defaultUIState,
} from '@/store/ui-store'

// --- Dashboard Store Context ---

export type DashboardStoreApi = ReturnType<typeof createDashboardStore>

export const DashboardStoreContext = createContext<DashboardStoreApi | undefined>(
  undefined,
)

// --- UI Store Context ---

export type UIStoreApi = ReturnType<typeof createUIStore>

export const UIStoreContext = createContext<UIStoreApi | undefined>(undefined)

// --- Combined Provider ---

export interface StoreProviderProps {
  children: ReactNode
}

export const StoreProvider = ({ children }: StoreProviderProps) => {
  const dashboardStoreRef = useRef<DashboardStoreApi>(null)
  const uiStoreRef = useRef<UIStoreApi>(null)

  if (!dashboardStoreRef.current) {
    dashboardStoreRef.current = createDashboardStore(defaultDashboardState)
  }

  if (!uiStoreRef.current) {
    uiStoreRef.current = createUIStore(defaultUIState)
  }

  return (
    <DashboardStoreContext.Provider value={dashboardStoreRef.current}>
      <UIStoreContext.Provider value={uiStoreRef.current}>
        {children}
      </UIStoreContext.Provider>
    </DashboardStoreContext.Provider>
  )
}

// --- Hooks ---

export const useDashboardStore = <T,>(
  selector: (store: DashboardStore) => T,
): T => {
  const dashboardStoreContext = useContext(DashboardStoreContext)

  if (!dashboardStoreContext) {
    throw new Error(`useDashboardStore must be used within StoreProvider`)
  }

  return useStore(dashboardStoreContext, selector)
}

export const useUIStore = <T,>(selector: (store: UIStore) => T): T => {
  const uiStoreContext = useContext(UIStoreContext)

  if (!uiStoreContext) {
    throw new Error(`useUIStore must be used within StoreProvider`)
  }

  return useStore(uiStoreContext, selector)
}

