'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import ParticleBackground from './ParticleBackground';
import BioBackground from './BioBackground';
import ErrorBoundary from './ErrorBoundary';
import MaintenanceNotice from './MaintenanceNotice';
import { LanguageProvider } from '../lib/i18n';
import { prewarmBackend } from '../lib/backendWarmup';
import { Toaster } from 'react-hot-toast';

export default function ClientProvider({ children }: { children: ReactNode }) {
  // Start waking the free-tier backend as early as possible so it is likely warm
  // by the time the user submits anything. Fire-and-forget; never blocks render.
  useEffect(() => {
    void prewarmBackend();
  }, []);

  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            gcTime: 5 * 60 * 1000,
            refetchOnWindowFocus: false,
            retry: (failureCount: number, error: unknown) => {
              const statusCode = (error as { statusCode?: number } | null)?.statusCode;
              if (statusCode === 401 || statusCode === 403) return false;
              // A request that already waited out the 60s timeout should not be
              // retried twice more; three attempts look like an endless spinner.
              const code = (error as { code?: string } | null)?.code;
              const message = (error as { message?: string } | null)?.message;
              if (code === 'ECONNABORTED' || message?.includes('timeout')) return false;
              return failureCount < 2;
            },
          },
          mutations: {
            retry: false,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <ErrorBoundary>
          <ParticleBackground />
          <BioBackground />
          <div className="relative z-10">{children}</div>
          <MaintenanceNotice />
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#ffffff',
                color: '#334155',
                borderRadius: '12px',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)',
                padding: '16px 20px',
                fontSize: '14px',
              },
              success: {
                style: {
                  borderLeft: '4px solid #10b981',
                },
              },
              error: {
                style: {
                  borderLeft: '4px solid #ef4444',
                },
              },
            }}
          />
        </ErrorBoundary>
      </LanguageProvider>
    </QueryClientProvider>
  );
}
