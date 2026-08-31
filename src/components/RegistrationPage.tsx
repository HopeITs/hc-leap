import React from 'react';
import { AuthPortalModal } from './AuthPortalModal';
import type { AuthSession } from '../types/auth';
import type { LeaderProfile } from '../types';

export const RegistrationPage = ({ onAuthSuccess, onCancel }: {
  onAuthSuccess: (session: AuthSession, profile?: LeaderProfile) => void;
  onCancel?: () => void;
}) => <>
  <button type="button" onClick={onCancel} className="m-4 rounded-lg border px-4 py-2">Back / رجوع</button>
  <AuthPortalModal isOpen initialTab="signup" onAuthSuccess={onAuthSuccess} />
</>;
