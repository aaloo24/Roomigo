import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { Outlet } from 'react-router'
import { SessionProvider } from '../features/auth/session-provider'

export default function AccountShell() {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, retry: 1 } } }))
  return (
    <QueryClientProvider client={client}>
      <SessionProvider>
        <Outlet />
      </SessionProvider>
    </QueryClientProvider>
  )
}
