import type { UserRole } from '@/types/domain';

export type PermissionAction =
  | 'trade:read'
  | 'document:upload'
  | 'extraction:verify'
  | 'matching:run'
  | 'settlement:validate'
  | 'exception:assign_self'
  | 'exception:assign_any'
  | 'exception:investigate'
  | 'exception:submit_approval'
  | 'exception:resolve'
  | 'approval:decide'
  | 'ai:run'
  | 'admin:counterparties'
  | 'admin:ssi'
  | 'admin:users'
  | 'admin:settings'
  | 'reports:export'
  | 'audit:read_all';

export const ROLE_LABELS: Record<UserRole, string> = {
  ANALYST: 'Operations Analyst',
  SUPERVISOR: 'Operations Supervisor',
  ADMIN: 'System Administrator',
  AUDITOR: 'Auditor (Read-Only)',
};

export const ROLE_PERMISSIONS: Record<UserRole, PermissionAction[]> = {
  ANALYST: [
    'trade:read',
    'document:upload',
    'extraction:verify',
    'matching:run',
    'settlement:validate',
    'exception:assign_self',
    'exception:investigate',
    'exception:submit_approval',
    'exception:resolve',
    'ai:run',
    'reports:export',
  ],
  SUPERVISOR: [
    'trade:read',
    'document:upload',
    'extraction:verify',
    'matching:run',
    'settlement:validate',
    'exception:assign_self',
    'exception:assign_any',
    'exception:investigate',
    'exception:submit_approval',
    'exception:resolve',
    'approval:decide',
    'ai:run',
    'reports:export',
    'audit:read_all',
  ],
  ADMIN: [
    'trade:read',
    'admin:counterparties',
    'admin:ssi',
    'admin:users',
    'admin:settings',
    'reports:export',
    'audit:read_all',
  ],
  AUDITOR: ['trade:read', 'reports:export', 'audit:read_all'],
};

export function hasPermission(role: UserRole | undefined, action: PermissionAction): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role].includes(action);
}
