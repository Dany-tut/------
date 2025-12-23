import { useEffect } from 'react'
import Scene3D from '../components/3D/Scene3D'
import Compass from '../components/Navigation/Compass'
import LocationMarkers from '../components/Navigation/LocationMarkers'
import ViewModeControls from '../components/Navigation/ViewModeControls'
import BottomNavigation from '../components/Navigation/BottomNavigation'
import TutorialPopup from '../components/UI/TutorialPopup'
import { useAppStore } from '../store/useAppStore'

function HomePage() {
  const { tutorial, setTutorialStep, completeTutorial } = useAppStore()

  // Инициализация данных (заглушка)
  useEffect(() => {
    // Здесь будет загрузка данных о локациях
  }, [])

  const handleTutorialNext = () => {
    if (tutorial.currentStep < tutorial.totalSteps) {
      setTutorialStep(tutorial.currentStep + 1)
    } else {
      completeTutorial()
    }
  }

  const handleTutorialSkip = () => {
    completeTutorial()
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-white" style={{
      // Поддержка safe-area-inset для устройств с вырезами
      paddingTop: 'env(safe-area-inset-top)',
      paddingBottom: 'env(safe-area-inset-bottom)',
      paddingLeft: 'env(safe-area-inset-left)',
      paddingRight: 'env(safe-area-inset-right)',
    }}>
      {/* 3D Сцена */}
      <Scene3D />

      {/* Компас */}
      <div className="absolute top-4 left-4 z-10">
        <Compass />
      </div>

      {/* Метки локаций */}
      <LocationMarkers />

      {/* Элементы управления просмотром */}
      <div className="absolute top-20 right-4 z-10 flex flex-col gap-2">
        <ViewModeControls />
      </div>

      {/* Туториал */}
      {!tutorial.completed && (
        <TutorialPopup
          currentStep={tutorial.currentStep}
          totalSteps={tutorial.totalSteps}
          onNext={handleTutorialNext}
          onSkip={handleTutorialSkip}
        />
      )}

      {/* Нижняя навигация */}
      <BottomNavigation />
    </div>
  )
}

export default HomePage

