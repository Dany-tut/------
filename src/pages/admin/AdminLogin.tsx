import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminStore } from '@/store/useAdminStore';
import { useHoverRadialEffect } from '@/hooks/useHoverRadialEffect';
import { useTheme } from '@/hooks/useTheme';

export function AdminLogin() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAdminStore();
  const navigate = useNavigate();
  const loginButtonEffect = useHoverRadialEffect(!isLoading);
  const { theme } = useTheme();

  // ВРЕМЕННО: автоматический вход для демо
  useEffect(() => {
    const autoLogin = async () => {
      setIsLoading(true);
      const success = await login(''); // Пустой пароль для демо
      setIsLoading(false);
      if (success) {
        navigate('/admin/functions');
      }
    };
    autoLogin();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    const success = await login(password || ''); // Принимаем любой пароль для демо
    setIsLoading(false);

    if (success) {
      navigate('/admin/functions');
    } else {
      setError('Неверный пароль');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-black transition-colors">
      <div className="modal-panel bg-white dark:bg-[#0A0A0A] rounded-[2rem] shadow-lg dark:shadow-gray-900 p-8 w-full max-w-md border dark:border-[#1A1A1A]">
        <h1 className="text-2xl font-bold mb-6 text-center text-black dark:text-white">
          Вход в админ-панель
        </h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2 text-black dark:text-white">Пароль</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 dark:border-[#1A1A1A] rounded-lg focus:ring-2 focus:ring-black dark:focus:ring-white focus:border-transparent bg-white dark:bg-[#0A0A0A] text-black dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
              placeholder="Введите пароль"
              required
            />
          </div>
          {error && (
            <div className="text-red-500 dark:text-red-400 text-sm">{error}</div>
          )}
          <button
            ref={loginButtonEffect.buttonRef}
            type="submit"
            disabled={isLoading}
            onMouseEnter={(e) => loginButtonEffect.handleMouseEnter(e)}
            onMouseLeave={(e) => loginButtonEffect.handleMouseLeave(e)}
            onMouseMove={loginButtonEffect.handleMouseMove}
            onWheel={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            className={`
              w-full px-4 py-3 rounded-lg font-medium transition-colors overflow-hidden
              ${
                isLoading
                  ? 'bg-gray-200 dark:bg-[#111111] text-gray-400 dark:text-gray-500 cursor-not-allowed'
                  : 'bg-gray-900 dark:bg-gray-400 text-white shadow-lg dark:shadow-gray-600/50'
              }
            `}
            style={loginButtonEffect.getButtonStyle()}
          >
            <span className="relative z-10">{isLoading ? 'Вход...' : 'Войти'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
