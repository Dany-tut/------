import { useAppStore } from '../../store/useAppStore'
import { NavItem } from '../../types'

function BottomNavigation() {
  const { currentNavItem, setCurrentNavItem, favorites } = useAppStore()

  const navItems: { id: NavItem; icon: string; label: string }[] = [
    { id: 'home', icon: '🏠', label: 'Главная' },
    { id: 'list', icon: '☰', label: 'Список' },
    { id: 'favorites', icon: '❤️', label: 'Избранное' },
    { id: 'grid', icon: '⊞', label: 'Сетка' },
    { id: 'call', icon: '📞', label: 'Звонок' },
  ]

  const favoritesCount = favorites.length

  return (
    <div 
      className="absolute bottom-0 left-0 right-0 z-10"
      style={{
        // Учитываем safe-area-inset снизу для устройств с вырезами
        paddingBottom: 'env(safe-area-inset-bottom)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
      }}
    >
      <div className="bg-white/90 backdrop-blur-sm border-t border-gray-200">
        <div className="flex justify-around items-center py-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setCurrentNavItem(item.id)}
              className={`relative flex flex-col items-center justify-center w-16 h-16 rounded-full transition-all ${
                currentNavItem === item.id
                  ? 'bg-black text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
              title={item.label}
            >
              <span className="text-2xl">{item.icon}</span>
              {item.id === 'favorites' && favoritesCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-blue-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {favoritesCount}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

export default BottomNavigation

