import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { StatusBadge } from '@/components/feedback/StatusBadge';
import { AuthProvider } from '@/features/auth/AuthContext';
import { LoginPage } from '@/features/auth/LoginPage';

function renderWithProviders(ui: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <AuthProvider>
        <MemoryRouter>{ui}</MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe('UI Components & Official Team Demo Personas', () => {
  it('renders StatusBadge with explicit accessible label text', () => {
    render(<StatusBadge status="SSI_MISMATCH" />);
    expect(screen.getByText('SSI Mismatch')).toBeInTheDocument();
  });

  it('displays all five official team member demo accounts on Login', async () => {
    renderWithProviders(<LoginPage />);
    expect(await screen.findByText('Vishal Khairnar')).toBeInTheDocument();
    expect(screen.getByText('Yuvraj Vikhe')).toBeInTheDocument();
    expect(screen.getByText('Akanksha Naik')).toBeInTheDocument();
    expect(screen.getByText('Sameer Jadhav')).toBeInTheDocument();
    expect(screen.getByText('Athrv Chavan')).toBeInTheDocument();
  });
});
