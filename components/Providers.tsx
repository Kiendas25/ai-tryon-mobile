'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { create } from 'zustand';
import { ReactNode } from 'react';
import type { SubscriptionTier } from '@/constants';

interface AppState {
  user: { id: string; name: string; email: string } | null;
  credits: number;
  subscriptionTier: SubscriptionTier;
  signInDemo: () => void;
  spendCredit: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  user: { id: 'demo-user', name: 'Fashion Girl', email: 'demo@aitryon.app' },
  credits: 50,
  subscriptionTier: 'free',
  signInDemo: () => set({ user: { id: 'demo-user', name: 'Fashion Girl', email: 'demo@aitryon.app' } }),
  spendCredit: () => set(s => ({ credits: Math.max(0, s.credits - 1) })),
}));

let queryClient: QueryClient | null = null;

function getQueryClient() {
  if (!queryClient) {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          staleTime: 60_000,
          retry: 1,
          refetchOnWindowFocus: false,
        },
      },
    });
  }
  return queryClient;
}

export function Providers({ children }: { children: ReactNode }) {
  const client = getQueryClient();
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
