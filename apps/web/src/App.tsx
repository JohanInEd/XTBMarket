import { Navigate, Route, Routes } from 'react-router-dom'

import { ProtectedRoute } from '@/components/ProtectedRoute'
import { AppShell } from '@/components/layout/AppShell'
import { DashboardPage } from '@/pages/DashboardPage'
import { LoginPage } from '@/pages/LoginPage'
import { PlaceholderPage } from '@/pages/PlaceholderPage'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route
            path="/screener"
            element={<PlaceholderPage title="Screener" phase={1} />}
          />
          <Route
            path="/portfolio"
            element={<PlaceholderPage title="Portfolio" phase={2} />}
          />
          <Route
            path="/recommendations"
            element={<PlaceholderPage title="AI Signals" phase={3} />}
          />
          <Route
            path="/alerts"
            element={<PlaceholderPage title="Alerts" phase={2} />}
          />
          <Route
            path="/chat"
            element={<PlaceholderPage title="AI Assistant" phase={4} />}
          />
          <Route
            path="/settings"
            element={<PlaceholderPage title="Settings" phase={0} />}
          />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
