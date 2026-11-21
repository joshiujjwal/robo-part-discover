import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ClerkProvider } from '@clerk/clerk-react';
import { App } from './App';
import 'virtual:tailwind.css';

const queryClient = new QueryClient();
const root = document.getElementById('root');
if (!root) throw new Error('Missing application root');
const key = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      {key ? (
        <ClerkProvider publishableKey={key}>
          <App hasAccountProvider />
        </ClerkProvider>
      ) : (
        <App />
      )}
    </QueryClientProvider>
  </StrictMode>,
);
