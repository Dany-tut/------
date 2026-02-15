import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { formatPrice } from '@/utils/pricing';
import { useTheme } from '@/hooks/useTheme';
import { Skeleton, SkeletonCard, SkeletonText } from '@/components/Skeleton';
import { AddAttachmentsSection } from '@/components/AddAttachmentsSection';
import { AttachmentsHistory } from '@/components/AttachmentsHistory';
import { getFaviconUrl } from '@/utils/favicon';
import type { ProjectRequest, CostCalculation } from '@/types';

export function QuoteViewPage() {
  const { token } = useParams<{ token: string }>();
  const { theme } = useTheme();
  const [project, setProject] = useState<ProjectRequest | null>(null);
  const [functions, setFunctions] = useState<any[]>([]);
  const [directions, setDirections] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!token) return;

    const loadData = async () => {
      try {
        // Загружаем проект
        const projectResponse = await fetch(`/api/projects/${token}`);
        if (projectResponse.ok) {
          const projectData = await projectResponse.json();
          setProject(projectData);
        }

        // Загружаем функции — только активные (как в админке с галочкой «Активна»)
        const functionsResponse = await fetch('/api/functions?isActive=true');
        if (functionsResponse.ok) {
          const functionsData = await functionsResponse.json();
          setFunctions(functionsData.filter((f: { isActive?: boolean }) => f.isActive !== false));
        }

        // Загружаем направления
        const directionsResponse = await fetch('/api/directions');
        if (directionsResponse.ok) {
          const directionsData = await directionsResponse.json();
          setDirections(directionsData);
        }
      } catch (error) {
        console.error('Ошибка загрузки данных:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [token]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-black">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black dark:border-white mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Загрузка...</p>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-black">
        <p className="text-gray-600 dark:text-gray-400">КП не найдено</p>
      </div>
    );
  }

  const selectedFunctions = project.selectedFunctions
    .map((sf) => {
      const func = functions.find((f) => f.id === sf.functionId);
      return func ? { ...func, qty: sf.qty } : null;
    })
    .filter((f): f is NonNullable<typeof f> => f !== null);

  const direction = directions.find(d => d.id === project.directionId);
  const costCalculation = project.costCalculation;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-black py-12 px-4 transition-colors">
      <div className="max-w-4xl mx-auto">
        {/* Заголовок */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4 text-black dark:text-white">Коммерческое предложение</h1>
          <p className="text-xl text-gray-600 dark:text-gray-400">{project.projectTitle}</p>
        </div>

        {/* Информация о проекте */}
        <div className="bg-white dark:bg-[#0A0A0A] rounded-lg shadow-sm border border-gray-200 dark:border-[#1A1A1A] p-6 mb-6">
          <h2 className="text-2xl font-semibold mb-4 text-black dark:text-white">Информация о проекте</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Компания</p>
              <p className="font-medium text-black dark:text-white">{project.company}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Город</p>
              <p className="font-medium text-black dark:text-white">{project.city}</p>
            </div>
            {direction && (
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Направление</p>
                <p className="font-medium text-black dark:text-white">{direction.title}</p>
              </div>
            )}
            {project.mainRequestText && (
              <div className="md:col-span-2">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Описание проекта</p>
                <p className="text-black dark:text-white">{project.mainRequestText}</p>
              </div>
            )}
          </div>
        </div>

        {/* Выбранный функционал */}
        <div className="bg-white dark:bg-[#0A0A0A] rounded-lg shadow-sm border border-gray-200 dark:border-[#1A1A1A] p-6 mb-6">
          <h2 className="text-2xl font-semibold mb-4 text-black dark:text-white">Выбранный функционал</h2>
          <div className="space-y-4">
            {selectedFunctions.map((func) => (
              <div key={func.id} className="border-b border-gray-200 dark:border-[#1A1A1A] pb-4 last:border-0 last:pb-0">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg text-black dark:text-white mb-1">{func.title}</h3>
                    <p className="text-gray-600 dark:text-gray-400 mb-2">{func.shortDescription}</p>
                    {func.fullDescription && (
                      <p className="text-sm text-gray-500 dark:text-gray-500">{func.fullDescription}</p>
                    )}
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">Количество: {func.qty}</p>
                  </div>
                  <div className="ml-4 text-right">
                    <p className="text-xl font-bold text-black dark:text-white">
                      {formatPrice(func.priceRub * func.qty)}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {formatPrice(func.priceRub)} × {func.qty}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Расчет стоимости */}
        {costCalculation && (
          <div className="bg-white dark:bg-[#0A0A0A] rounded-lg shadow-sm border border-gray-200 dark:border-[#1A1A1A] p-6 mb-6">
            <h2 className="text-2xl font-semibold mb-4 text-black dark:text-white">Расчет стоимости</h2>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Себестоимость продукта</span>
                <span className="font-medium text-black dark:text-white">{formatPrice(costCalculation.productCost)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">
                  Накладные расходы ({costCalculation.overheadPercent}%)
                </span>
                <span className="font-medium text-black dark:text-white">{formatPrice(costCalculation.overheadAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">
                  Прибыль ({costCalculation.profitPercent}%)
                </span>
                <span className="font-medium text-black dark:text-white">{formatPrice(costCalculation.profitAmount)}</span>
              </div>
              <div className="border-t border-gray-200 dark:border-[#1A1A1A] pt-3 mt-3">
                <div className="flex justify-between items-center">
                  <span className="text-xl font-semibold text-black dark:text-white">Итого</span>
                  <span className="text-3xl font-bold text-black dark:text-white">
                    {formatPrice(costCalculation.finalPrice)}
                  </span>
                </div>
                <div className="flex justify-between mt-2">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Маржинальность</span>
                  <span className="text-sm font-semibold text-green-600 dark:text-green-400">
                    {costCalculation.marginPercent.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Прикрепленные файлы и ссылки */}
        {(project.attachments.files.length > 0 || project.attachments.links.length > 0) && (
          <div className="bg-white dark:bg-[#0A0A0A] rounded-lg shadow-sm border border-gray-200 dark:border-[#1A1A1A] p-6 mb-6">
            <h2 className="text-2xl font-semibold mb-4 text-black dark:text-white">Прикрепленные материалы</h2>
            {project.attachments.files.length > 0 && (
              <div className="mb-4">
                <h3 className="font-medium mb-2 text-black dark:text-white">Файлы</h3>
                <div className="space-y-2">
                  {project.attachments.files.map((file) => (
                    <a
                      key={file.id}
                      href={file.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                      </svg>
                      <span>{file.name}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}
            {project.attachments.links.length > 0 && (
              <div>
                <h3 className="font-medium mb-2 text-black dark:text-white">Ссылки</h3>
                <div className="space-y-2">
                  {project.attachments.links.map((link, index) => (
                    <a
                      key={index}
                      href={link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-blue-600 dark:text-blue-400 hover:underline break-all"
                    >
                      <div className="flex-shrink-0 w-5 h-5 flex items-center justify-center rounded overflow-hidden bg-gray-100 dark:bg-gray-800">
                        <img
                          src={getFaviconUrl(link)}
                          alt=""
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            const target = e.currentTarget;
                            target.style.display = 'none';
                            const parent = target.parentElement;
                            if (parent) {
                              parent.innerHTML = `
                                <svg class="w-5 h-5 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                                </svg>
                              `;
                            }
                          }}
                        />
                      </div>
                      <span>{link}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Секция добавления дополнительных файлов/ссылок */}
        {(project.status === 'sent' || project.status === 'in_work') && (
          <div className="bg-white dark:bg-[#0A0A0A] rounded-lg shadow-sm border border-gray-200 dark:border-[#1A1A1A] p-6 mb-6">
            <AddAttachmentsSection
              token={project.token}
              onAttachmentsAdded={async () => {
                // Обновляем проект после добавления
                const response = await fetch(`/api/projects/${project.token}`);
                if (response.ok) {
                  const projectData = await response.json();
                  setProject(projectData);
                }
              }}
              history={project.attachments.history || []}
            />
            {project.attachments.history && project.attachments.history.length > 0 && (
              <div className="mt-8 pt-8 border-t border-gray-200 dark:border-[#1A1A1A]">
                <AttachmentsHistory
                  history={project.attachments.history}
                  onRemove={async () => {
                    // Обновляем проект после удаления
                    const response = await fetch(`/api/projects/${project.token}`);
                    if (response.ok) {
                      const projectData = await response.json();
                      setProject(projectData);
                    }
                  }}
                  canRemove={true}
                  token={project.token}
                />
              </div>
            )}
          </div>
        )}

        {/* Кнопка перехода к договору */}
        <div className="text-center">
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            После ознакомления с коммерческим предложением вы можете перейти к этапу договора
          </p>
          <button
            onClick={async () => {
              if (!token) return;
              try {
                const response = await fetch(`/api/projects/${token}`, {
                  method: 'PUT',
                  headers: {
                    'Content-Type': 'application/json',
                  },
                  body: JSON.stringify({
                    ...project,
                    status: 'contract',
                  }),
                });
                if (response.ok) {
                  alert('Проект переведен в стадию "Договор". Мы свяжемся с вами в ближайшее время.');
                  setProject({ ...project, status: 'contract' });
                }
              } catch (error) {
                console.error('Ошибка обновления статуса:', error);
                alert('Ошибка обновления статуса');
              }
            }}
            disabled={project.status === 'contract'}
            className="px-6 py-3 bg-gray-900 dark:bg-gray-400 text-white shadow-lg dark:shadow-gray-600/50 rounded-lg font-semibold hover:bg-gray-800 dark:hover:bg-gray-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {project.status === 'contract' ? 'Проект в стадии "Договор"' : 'Перейти к договору'}
          </button>
        </div>
      </div>
    </div>
  );
}
