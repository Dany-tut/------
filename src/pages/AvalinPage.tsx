import React from 'react';

const AvalinPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-white dark:bg-black w-full overflow-x-hidden avalin-page">
      {/* Main Container - предотвращает наложения */}
      <div className="w-full max-w-full mx-auto">
        {/* Hero Section */}
        <section className="relative w-full overflow-hidden mb-8 sm:mb-12 lg:mb-16">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16 lg:pt-24 pb-8 sm:pb-12 lg:pb-16">
            <div className="max-w-7xl mx-auto">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-center mb-6">
                Авалин
              </h1>
              <p className="text-lg sm:text-xl text-center text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
                Добро пожаловать
              </p>
            </div>
          </div>
        </section>

        {/* Content Sections - с правильными отступами */}
        <section className="w-full mb-8 sm:mb-12 lg:mb-16">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto flex flex-col gap-8 sm:gap-12 lg:gap-16">
              {/* Block 1 */}
              <div className="w-full bg-gray-50 dark:bg-gray-900 rounded-2xl p-6 sm:p-8 lg:p-12 relative z-0">
                <h2 className="text-2xl sm:text-3xl font-semibold mb-4">
                  Раздел 1
                </h2>
                <p className="text-gray-700 dark:text-gray-300">
                  Контент первого раздела
                </p>
              </div>

              {/* Block 2 */}
              <div className="w-full bg-gray-50 dark:bg-gray-900 rounded-2xl p-6 sm:p-8 lg:p-12 relative z-0">
                <h2 className="text-2xl sm:text-3xl font-semibold mb-4">
                  Раздел 2
                </h2>
                <p className="text-gray-700 dark:text-gray-300">
                  Контент второго раздела
                </p>
              </div>

              {/* Block 3 */}
              <div className="w-full bg-gray-50 dark:bg-gray-900 rounded-2xl p-6 sm:p-8 lg:p-12 relative z-0">
                <h2 className="text-2xl sm:text-3xl font-semibold mb-4">
                  Раздел 3
                </h2>
                <p className="text-gray-700 dark:text-gray-300">
                  Контент третьего раздела
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Footer - с отступом сверху */}
        <footer className="w-full py-8 sm:py-12 border-t border-gray-200 dark:border-gray-800 mt-8 sm:mt-12 lg:mt-16 relative z-0">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto text-center">
              <p className="text-gray-600 dark:text-gray-400">
                © 2024 Авалин. Все права защищены.
              </p>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default AvalinPage;
