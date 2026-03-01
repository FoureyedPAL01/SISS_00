import React from 'react';
import { RouterProvider } from 'react-router';
import { router } from './routes';
import { SettingsProvider } from './context/SettingsContext';
import { LiveDataProvider } from './context/LiveDataContext';

export default function App() {
  return (
    <SettingsProvider>
      <LiveDataProvider>
        <RouterProvider router={router} />
      </LiveDataProvider>
    </SettingsProvider>
  );
}
