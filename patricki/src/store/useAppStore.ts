import { create } from 'zustand'
import { LocationMarker, ViewMode, NavItem, TutorialState, FavoriteItem } from '../types'

interface AppState {
  // Навигация
  currentNavItem: NavItem
  setCurrentNavItem: (item: NavItem) => void

  // Режим просмотра
  viewMode: ViewMode
  setViewMode: (mode: ViewMode) => void

  // Метки локаций
  markers: LocationMarker[]
  selectedMarker: LocationMarker | null
  setMarkers: (markers: LocationMarker[]) => void
  setSelectedMarker: (marker: LocationMarker | null) => void

  // Туториал
  tutorial: TutorialState
  setTutorialStep: (step: number) => void
  completeTutorial: () => void

  // Избранное
  favorites: FavoriteItem[]
  addFavorite: (locationId: string) => void
  removeFavorite: (locationId: string) => void
  isFavorite: (locationId: string) => boolean
}

export const useAppStore = create<AppState>((set, get) => ({
  // Навигация
  currentNavItem: 'home',
  setCurrentNavItem: (item) => set({ currentNavItem: item }),

  // Режим просмотра
  viewMode: 'default',
  setViewMode: (mode) => set({ viewMode: mode }),

  // Метки локаций
  markers: [],
  selectedMarker: null,
  setMarkers: (markers) => set({ markers }),
  setSelectedMarker: (marker) => set({ selectedMarker: marker }),

  // Туториал
  tutorial: {
    currentStep: 1,
    totalSteps: 3,
    completed: false,
  },
  setTutorialStep: (step) =>
    set((state) => ({
      tutorial: { ...state.tutorial, currentStep: step },
    })),
  completeTutorial: () =>
    set((state) => ({
      tutorial: { ...state.tutorial, completed: true },
    })),

  // Избранное
  favorites: [],
  addFavorite: (locationId) => {
    const favorites = get().favorites
    if (!favorites.find((f) => f.locationId === locationId)) {
      set({
        favorites: [
          ...favorites,
          { id: Date.now().toString(), locationId, addedAt: new Date() },
        ],
      })
    }
  },
  removeFavorite: (locationId) => {
    set({
      favorites: get().favorites.filter((f) => f.locationId !== locationId),
    })
  },
  isFavorite: (locationId) => {
    return get().favorites.some((f) => f.locationId === locationId)
  },
}))



















