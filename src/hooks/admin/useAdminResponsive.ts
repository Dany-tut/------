/**
 * Хук для определения размера экрана в админской части
 * Изолирован от клиентской части
 */

import { useState, useEffect } from 'react';
import { isAdminMobile, isAdminTablet, isAdminDesktop } from '@/utils/responsive/adminResponsive';

export function useAdminResponsive() {
  const [isMobile, setIsMobile] = useState(() => 
    typeof window !== 'undefined' ? isAdminMobile() : false
  );
  const [isTablet, setIsTablet] = useState(() => 
    typeof window !== 'undefined' ? isAdminTablet() : false
  );
  const [isDesktop, setIsDesktop] = useState(() => 
    typeof window !== 'undefined' ? isAdminDesktop() : false
  );

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(isAdminMobile());
      setIsTablet(isAdminTablet());
      setIsDesktop(isAdminDesktop());
    };

    window.addEventListener('resize', handleResize);
    handleResize(); // Проверяем при монтировании

    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return { isMobile, isTablet, isDesktop };
}







