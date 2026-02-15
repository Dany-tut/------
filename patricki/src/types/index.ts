// Типы для проекта Патрики

// Направления компаса
export type CompassDirection = 'С' | 'З' | 'В' | 'Ю'

// Метка локации (Литер)
export interface LocationMarker {
  id: string
  name: string // Например: "1.1 Литер", "Литер 2"
  position: [number, number, number] // x, y, z координаты
  description?: string
}

// Пешеходная точка
export interface PedestrianPoint {
  id: string
  position: [number, number, number]
  connectedTo?: string[] // ID других точек
}

// Режим просмотра
export type ViewMode = 'default' | 'eye' | 'home' | 'layers'

// Навигационный элемент
export type NavItem = 'home' | 'list' | 'favorites' | 'grid' | 'call'

// Состояние туториала
export interface TutorialState {
  currentStep: number
  totalSteps: number
  completed: boolean
}

// Избранный объект
export interface FavoriteItem {
  id: string
  locationId: string
  addedAt: Date
}



















