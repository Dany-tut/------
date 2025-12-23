/**
 * Хук для определения размера экрана в клиентской части
 * Изолирован от админской части
 */

import { useState, useEffect } from 'react';
import { isClientMobile, isClientTablet, isClientDesktop } from '@/utils/responsive/clientResponsive';

export function useClientResponsive() {
  const [isMobile, setIsMobile] = useState(() => 
    typeof window !== 'undefined' ? isClientMobile() : false
  );
  const [isTablet, setIsTablet] = useState(() => 
    typeof window !== 'undefined' ? isClientTablet() : false
  );
  const [isDesktop, setIsDesktop] = useState(() => 
    typeof window !== 'undefined' ? isClientDesktop() : false
  );

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(isClientMobile());
      setIsTablet(isClientTablet());
      setIsDesktop(isClientDesktop());
    };

    window.addEventListener('resize', handleResize);
    handleResize(); // Проверяем при монтировании

    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return { isMobile, isTablet, isDesktop };
}







