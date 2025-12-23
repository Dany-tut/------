import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useProjectStore } from '@/store/useProjectStore';
import { FixedNavigation } from '@/components/FixedNavigation';

const projectInfoSchema = z.object({
  // Временно закомментировано для тестирования
  // company: z.string().min(1, 'Обязательное поле'),
  company: z.string().optional(),
  // city: z.string().min(1, 'Обязательное поле'),
  city: z.string().optional(),
  // projectTitle: z.string().min(1, 'Обязательное поле'),
  projectTitle: z.string().optional(),
  // clientName: z.string().min(1, 'Обязательное поле'),
  clientName: z.string().optional(),
  // phone: z.string().min(1, 'Обязательное поле'),
  phone: z.string().optional(),
  // email: z.string().email('Некорректный email'),
  email: z.union([z.string().email('Некорректный email'), z.literal('')]).optional(),
  mainRequestText: z.string().optional(),
});

type ProjectInfoForm = z.infer<typeof projectInfoSchema>;

export function Step2ProjectInfo() {
  const { currentProject, updateProjectInfo, prevStep, nextStep, scrollPositions, currentStep } = useProjectStore();
  const prevStepRef = useRef<number>(currentStep);

  // Отслеживаем изменение шага без автоматического скролла
  useEffect(() => {
    prevStepRef.current = currentStep;
  }, [currentStep]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProjectInfoForm>({
    resolver: zodResolver(projectInfoSchema),
    defaultValues: {
      company: currentProject?.company || '',
      city: currentProject?.city || '',
      projectTitle: currentProject?.projectTitle || '',
      clientName: currentProject?.clientName || '',
      phone: currentProject?.phone || '',
      email: currentProject?.email || '',
      mainRequestText: currentProject?.mainRequestText || '',
    },
  });

  const onSubmit = (data: ProjectInfoForm) => {
    updateProjectInfo(data);
    nextStep();
  };

  const handleContinue = () => {
    handleSubmit(onSubmit)();
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl md:text-3xl font-bold mb-4 text-black dark:text-white">
          Информация о проекте
        </h1>
        <p className="text-gray-600 dark:text-gray-400 text-sm md:text-base">
          Эта информация поможет подготовить персонализированное коммерческое предложение
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div>
          <label className="block text-sm font-medium mb-2 text-black dark:text-white">
            Компания <span className="text-red-500">*</span>
          </label>
          <input
            {...register('company')}
            type="text"
            className="w-full px-4 py-3 border border-gray-300 dark:border-[#1A1A1A] rounded-lg focus:ring-2 focus:ring-black dark:focus:ring-white focus:border-transparent bg-white dark:bg-[#0A0A0A] text-black dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
            placeholder="Название компании"
          />
          {errors.company && (
            <p className="text-red-500 text-sm mt-1">{errors.company.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium mb-2 text-black dark:text-white">
            Город/местоположение <span className="text-red-500">*</span>
          </label>
          <input
            {...register('city')}
            type="text"
            className="w-full px-4 py-3 border border-gray-300 dark:border-[#1A1A1A] rounded-lg focus:ring-2 focus:ring-black dark:focus:ring-white focus:border-transparent bg-white dark:bg-[#0A0A0A] text-black dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
            placeholder="Город"
          />
          {errors.city && (
            <p className="text-red-500 text-sm mt-1">{errors.city.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium mb-2 text-black dark:text-white">
            Название проекта <span className="text-red-500">*</span>
          </label>
          <input
            {...register('projectTitle')}
            type="text"
            className="w-full px-4 py-3 border border-gray-300 dark:border-[#1A1A1A] rounded-lg focus:ring-2 focus:ring-black dark:focus:ring-white focus:border-transparent bg-white dark:bg-[#0A0A0A] text-black dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
            placeholder="Название проекта"
          />
          {errors.projectTitle && (
            <p className="text-red-500 text-sm mt-1">{errors.projectTitle.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium mb-2 text-black dark:text-white">
            Ваше имя (ФИО) <span className="text-red-500">*</span>
          </label>
          <input
            {...register('clientName')}
            type="text"
            className="w-full px-4 py-3 border border-gray-300 dark:border-[#1A1A1A] rounded-lg focus:ring-2 focus:ring-black dark:focus:ring-white focus:border-transparent bg-white dark:bg-[#0A0A0A] text-black dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
            placeholder="Иванов Иван Иванович"
          />
          {errors.clientName && (
            <p className="text-red-500 text-sm mt-1">{errors.clientName.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium mb-2 text-black dark:text-white">
            Телефон <span className="text-red-500">*</span>
          </label>
          <input
            {...register('phone')}
            type="tel"
            className="w-full px-4 py-3 border border-gray-300 dark:border-[#1A1A1A] rounded-lg focus:ring-2 focus:ring-black dark:focus:ring-white focus:border-transparent bg-white dark:bg-[#0A0A0A] text-black dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
            placeholder="+7 (999) 123-45-67"
          />
          {errors.phone && (
            <p className="text-red-500 text-sm mt-1">{errors.phone.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium mb-2 text-black dark:text-white">
            Email <span className="text-red-500">*</span>
          </label>
          <input
            {...register('email')}
            type="email"
            className="w-full px-4 py-3 border border-gray-300 dark:border-[#1A1A1A] rounded-lg focus:ring-2 focus:ring-black dark:focus:ring-white focus:border-transparent bg-white dark:bg-[#0A0A0A] text-black dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
            placeholder="example@mail.com"
          />
          {errors.email && (
            <p className="text-red-500 text-sm mt-1">{errors.email.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium mb-2 text-black dark:text-white">
            Основной запрос
          </label>
          <textarea
            {...register('mainRequestText')}
            rows={4}
            className="w-full px-4 py-3 border border-gray-300 dark:border-[#1A1A1A] rounded-lg focus:ring-2 focus:ring-black dark:focus:ring-white focus:border-transparent resize-none bg-white dark:bg-[#0A0A0A] text-black dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
            placeholder="Опишите ваш запрос..."
          />
        </div>

        {/* Отступ снизу для фиксированной навигации */}
        <div className="h-24 md:h-28"></div>
      </form>
      
      {/* Фиксированная навигация */}
      <FixedNavigation
        showBack
        onBack={prevStep}
        onContinue={handleContinue}
        continueLabel="Продолжить"
        hideCart={true}
      />
    </div>
  );
}
