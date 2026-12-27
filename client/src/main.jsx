import React from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from './App';
import './styles.css';
import {Capacitor,SystemBars,SystemBarType} from '@capacitor/core';
import {App as NativeApp} from '@capacitor/app';
import {configureNative} from './universal-ui/nativeBridge';

configureNative({Capacitor,SystemBars,SystemBarType,App:NativeApp});

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 2 * 60 * 1000,
            gcTime: 10 * 60 * 1000,
            refetchOnWindowFocus: false,
            retry: 1,
        },
    },
});


createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <QueryClientProvider client={queryClient}>
            <App />
        </QueryClientProvider>
    </React.StrictMode>
);
