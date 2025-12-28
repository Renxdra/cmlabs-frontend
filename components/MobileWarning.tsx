'use client';

import { useState, useEffect } from 'react';
import { Monitor } from 'lucide-react';

export default function MobileWarning() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    // Check if user is on mobile device
    const checkMobile = () => {
      const userAgent = navigator.userAgent.toLowerCase();
      const mobileKeywords = ['android', 'webos', 'iphone', 'ipad', 'ipod', 'blackberry', 'windows phone'];
      const isMobileDevice = mobileKeywords.some(keyword => userAgent.includes(keyword));
      const isSmallScreen = window.innerWidth < 1024; // Changed to 1024px for tablet detection too
      
      setIsMobile(isMobileDevice || isSmallScreen);
    };

    checkMobile();
    
    // Check on resize
    const handleResize = () => {
      if (window.innerWidth < 1024) {
        setIsMobile(true);
      } else {
        setIsMobile(false);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  if (!isMobile) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-primary to-secondary z-[9999] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-8 shadow-2xl text-center">
        <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-6">
          <Monitor className="w-8 h-8 text-primary" />
        </div>
        
        <h1 className="text-2xl font-bold text-gray-900 mb-3">
          Desktop Only
        </h1>
        
        <p className="text-gray-600 mb-6">
          This CRM system is designed exclusively for desktop use. Please access this application from a desktop or laptop computer with a minimum screen width of 1024px.
        </p>

        <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 mb-6">
          <p className="text-sm text-gray-700 font-medium mb-2">
            System Requirements:
          </p>
          <ul className="text-sm text-gray-600 space-y-1">
            <li>• Desktop or Laptop Computer</li>
            <li>• Minimum Resolution: 1024px width</li>
            <li>• Modern Web Browser (Chrome, Firefox, Safari, Edge)</li>
            <li>• Stable Internet Connection</li>
          </ul>
        </div>

        <p className="text-xs text-gray-500">
          For technical support, please contact your system administrator.
        </p>
      </div>
    </div>
  );
}
