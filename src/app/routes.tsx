import React from 'react';
import { createBrowserRouter } from 'react-router';
import { Layout } from './components/Layout';
import Dashboard from './pages/Dashboard';
import Irrigation from './pages/Irrigation';
import Weather from './pages/Weather';
import PumpControl from './pages/PumpControl';
import CropProfiles from './pages/CropProfiles';
import WaterUsage from './pages/WaterUsage';
import Fertigation from './pages/Fertigation';
import Alerts from './pages/Alerts';
import Settings from './pages/Settings';

export const router = createBrowserRouter([
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Dashboard },
      { path: 'irrigation', Component: Irrigation },
      { path: 'weather', Component: Weather },
      { path: 'pump', Component: PumpControl },
      { path: 'crops', Component: CropProfiles },
      { path: 'water', Component: WaterUsage },
      { path: 'fertigation', Component: Fertigation },
      { path: 'alerts', Component: Alerts },
      { path: 'settings', Component: Settings },
    ],
  },
]);