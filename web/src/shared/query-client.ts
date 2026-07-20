import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10_000,
      retry: (failureCount, error) => Boolean((error as { retryable?: boolean }).retryable) && failureCount < 2,
      refetchOnWindowFocus: true
    },
    mutations: {
      retry: false
    }
  }
});
