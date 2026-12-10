import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/app/layouts/AppShell';
import { ApprovalQueuePage } from '@/features/approvals/ApprovalQueuePage';
import { AuditLogPage } from '@/features/audit/AuditLogPage';
import { LoginPage } from '@/features/auth/LoginPage';
import { ProtectedRoute, RoleGuard } from '@/features/auth/RoleGuard';
import { UserProfilePage } from '@/features/auth/UserProfilePage';
import { CounterpartiesAndSsiPage } from '@/features/counterparties/CounterpartiesAndSsiPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { DocumentCenterPage } from '@/features/documents/DocumentCenterPage';
import { ExceptionCaseDetailsPage } from '@/features/exceptions/ExceptionCaseDetailsPage';
import { ExceptionQueuePage } from '@/features/exceptions/ExceptionQueuePage';
import { ExtractionReviewPage } from '@/features/extraction-review/ExtractionReviewPage';
import { AIInvestigationHubPage } from '@/features/investigation/AIInvestigationHubPage';
import { TradeMatchingPage } from '@/features/matching/TradeMatchingPage';
import { ReportsPage } from '@/features/reports/ReportsPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { SettlementReadinessPage } from '@/features/settlement/SettlementReadinessPage';
import { TradeBookPage } from '@/features/trade-book/TradeBookPage';
import { TradeDetailsPage } from '@/features/trade-book/TradeDetailsPage';
import { UserManagementPage } from '@/features/users/UserManagementPage';

export const AppRouter: React.FC = () => (
  <BrowserRouter>
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />

        <Route path="trades" element={<TradeBookPage />} />
        <Route path="trades/:tradeId" element={<TradeDetailsPage />} />

        <Route path="documents" element={<DocumentCenterPage />} />
        <Route
          path="extraction-review"
          element={
            <RoleGuard allowedRoles={['ANALYST', 'SUPERVISOR', 'AUDITOR']}>
              <ExtractionReviewPage />
            </RoleGuard>
          }
        />
        <Route
          path="extraction-review/:docId"
          element={
            <RoleGuard allowedRoles={['ANALYST', 'SUPERVISOR', 'AUDITOR']}>
              <ExtractionReviewPage />
            </RoleGuard>
          }
        />

        <Route
          path="matching"
          element={
            <RoleGuard allowedRoles={['ANALYST', 'SUPERVISOR', 'AUDITOR']}>
              <TradeMatchingPage />
            </RoleGuard>
          }
        />
        <Route
          path="settlement"
          element={
            <RoleGuard allowedRoles={['ANALYST', 'SUPERVISOR', 'AUDITOR']}>
              <SettlementReadinessPage />
            </RoleGuard>
          }
        />

        <Route path="exceptions" element={<ExceptionQueuePage scope="all" />} />
        <Route
          path="exceptions/assigned"
          element={
            <RoleGuard allowedRoles={['ANALYST', 'SUPERVISOR']}>
              <ExceptionQueuePage scope="assigned" />
            </RoleGuard>
          }
        />
        <Route path="exceptions/:caseId" element={<ExceptionCaseDetailsPage />} />

        <Route
          path="approvals"
          element={
            <RoleGuard allowedRoles={['ANALYST', 'SUPERVISOR', 'AUDITOR']}>
              <ApprovalQueuePage />
            </RoleGuard>
          }
        />

        <Route
          path="investigation"
          element={
            <RoleGuard allowedRoles={['ANALYST', 'SUPERVISOR', 'AUDITOR']}>
              <AIInvestigationHubPage />
            </RoleGuard>
          }
        />

        <Route path="reports" element={<ReportsPage />} />
        <Route path="counterparties" element={<CounterpartiesAndSsiPage />} />

        <Route
          path="users"
          element={
            <RoleGuard allowedRoles={['SUPERVISOR', 'ADMIN', 'AUDITOR']}>
              <UserManagementPage />
            </RoleGuard>
          }
        />

        <Route path="audit" element={<AuditLogPage />} />

        <Route
          path="settings"
          element={
            <RoleGuard allowedRoles={['SUPERVISOR', 'ADMIN']}>
              <SettingsPage />
            </RoleGuard>
          }
        />

        <Route path="profile" element={<UserProfilePage />} />
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  </BrowserRouter>
);
