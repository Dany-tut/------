interface TutorialPopupProps {
  currentStep: number
  totalSteps: number
  onNext: () => void
  onSkip: () => void
}

const tutorialSteps = [
  {
    text: 'Используйте выпадающее меню, чтобы выбрать метки локаций!',
  },
  {
    text: 'Вращайте модель, используя жесты или элементы управления!',
  },
  {
    text: 'Сохраняйте понравившиеся объекты в избранное!',
  },
]

function TutorialPopup({ currentStep, totalSteps, onNext, onSkip }: TutorialPopupProps) {
  const currentStepData = tutorialSteps[currentStep - 1]

  return (
    <div className="absolute inset-0 flex items-center justify-center z-30 pointer-events-none">
      <div className="bg-white/95 backdrop-blur-sm rounded-xl p-6 shadow-2xl max-w-sm mx-4 pointer-events-auto">
        {/* Заголовок */}
        <div className="flex justify-between items-center mb-4">
          <span className="text-sm text-gray-500">
            {currentStep}/{totalSteps}
          </span>
          <button
            onClick={onSkip}
            className="text-blue-500 text-sm hover:text-blue-600 transition-colors"
          >
            завершить обучение →
          </button>
        </div>

        {/* Текст шага */}
        <p className="text-gray-800 mb-6">{currentStepData?.text}</p>

        {/* Кнопка далее */}
        <div className="flex justify-end">
          <button
            onClick={onNext}
            className="bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600 transition-colors"
          >
            далее →
          </button>
        </div>
      </div>
    </div>
  )
}

export default TutorialPopup



















