import { createStore } from 'zustand/vanilla'

export type UIState = {
  isMobileMenuOpen: boolean
}

export type UIActions = {
  setMobileMenuOpen: (isOpen: boolean) => void
  toggleMobileMenu: () => void
}

export type UIStore = UIState & UIActions

export const defaultInitState: UIState = {
  isMobileMenuOpen: false,
}

export const createUIStore = (initState: UIState = defaultInitState) => {
  return createStore<UIStore>()((set) => ({
    ...initState,
    setMobileMenuOpen: (isMobileMenuOpen) => set({ isMobileMenuOpen }),
    toggleMobileMenu: () => set((state) => ({ isMobileMenuOpen: !state.isMobileMenuOpen })),
  }))
}

