'use client';

import { createContext, useContext, useState, ReactNode } from 'react';

export type PeriodType = 'this_week' | 'this_month' | 'custom';

export interface PeriodFilter {
  type: PeriodType;
  startDate?: string;
  endDate?: string;
  year?: number;
  month?: number;
}

interface PeriodContextType {
  periodFilter: PeriodFilter;
  setPeriodFilter: (filter: PeriodFilter) => void;
  getPeriodLabel: () => string;
  getApiParams: () => { period?: string; startDate?: string; endDate?: string; year?: number; month?: number };
}

const PeriodContext = createContext<PeriodContextType | undefined>(undefined);

export function PeriodProvider({ children }: { children: ReactNode }) {
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>({
    type: 'this_month',
  });

  const getPeriodLabel = (): string => {
    switch (periodFilter.type) {
      case 'this_week':
        return 'This Week';
      case 'this_month':
        return 'This Month';
      case 'custom':
        if (periodFilter.month !== undefined && periodFilter.year) {
          const date = new Date(periodFilter.year, periodFilter.month);
          return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        }
        return 'Custom';
      default:
        return 'This Month';
    }
  };

  const getApiParams = (): { period?: string; startDate?: string; endDate?: string; year?: number; month?: number } => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    let result;
    switch (periodFilter.type) {
      case 'this_week':
        result = { period: 'weekly', year: currentYear, month: currentMonth };
        break;
      case 'this_month':
        result = { period: 'monthly', year: currentYear, month: currentMonth };
        break;
      case 'custom':
        // For custom period, always prioritize year/month
        if (periodFilter.year !== undefined && periodFilter.month !== undefined) {
          result = { year: periodFilter.year, month: periodFilter.month };
        } else if (periodFilter.startDate && periodFilter.endDate) {
          result = { startDate: periodFilter.startDate, endDate: periodFilter.endDate };
        } else {
          result = { period: 'monthly', year: currentYear, month: currentMonth };
        }
        break;
      default:
        result = { period: 'monthly', year: currentYear, month: currentMonth };
    }
    
    return result;
  };

  return (
    <PeriodContext.Provider
      value={{
        periodFilter,
        setPeriodFilter,
        getPeriodLabel,
        getApiParams,
      }}
    >
      {children}
    </PeriodContext.Provider>
  );
}

export function usePeriod() {
  const context = useContext(PeriodContext);
  if (context === undefined) {
    throw new Error('usePeriod must be used within a PeriodProvider');
  }
  return context;
}
