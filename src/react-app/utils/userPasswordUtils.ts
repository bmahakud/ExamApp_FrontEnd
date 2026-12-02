export type PasswordMode = 'system' | 'manual';

export interface PasswordValidationResult {
  valid: boolean;
  mode: PasswordMode;
  error?: string;
}

export interface ResolvedCreatedCredentials {
  username: string;
  password?: string;
  passwordGenerated: boolean;
  role?: string;
  name?: string;
}

export const MIN_PASSWORD_LENGTH = 8;

/**
 * Validates password and confirmation fields without trimming valid passwords.
 * System-generated mode is selected ONLY when both fields are completely empty.
 */
export function validateUserPasswordInput(
  password: string,
  passwordConfirm: string,
  options: { requireManualForRole?: boolean; roleLabel?: string } = {}
): PasswordValidationResult {
  const { requireManualForRole = false, roleLabel = 'this role' } = options;

  // Deliberately empty in both fields -> System Generated Password mode
  if (password.length === 0 && passwordConfirm.length === 0) {
    if (requireManualForRole) {
      return {
        valid: false,
        mode: 'manual',
        error: `Password is required for ${roleLabel}`,
      };
    }
    return { valid: true, mode: 'system' };
  }

  // Confirmation-only input (password empty, confirm non-empty)
  if (password.length === 0 && passwordConfirm.length > 0) {
    return {
      valid: false,
      mode: 'manual',
      error: 'Please enter a password or leave both password fields empty for automatic generation',
    };
  }

  // Whitespace-only manual password
  if (password.trim().length === 0) {
    return {
      valid: false,
      mode: 'manual',
      error: 'Password cannot be whitespace only',
    };
  }

  // Missing confirmation
  if (passwordConfirm.length === 0) {
    return {
      valid: false,
      mode: 'manual',
      error: 'Please confirm the password',
    };
  }

  // Exact match check (no trimming)
  if (password !== passwordConfirm) {
    return {
      valid: false,
      mode: 'manual',
      error: 'Passwords do not match',
    };
  }

  // Minimum length policy
  if (password.length < MIN_PASSWORD_LENGTH) {
    return {
      valid: false,
      mode: 'manual',
      error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long`,
    };
  }

  return { valid: true, mode: 'manual' };
}

/**
 * Resolves credential display state strictly from the backend response and selected mode.
 * Never fabricates or overwrites a password on the client.
 */
export function resolveCreatedCredentials(
  responseData: Record<string, unknown> | null | undefined,
  mode: PasswordMode,
  fallback: { username?: string; role?: string; name?: string } = {}
): ResolvedCreatedCredentials {
  const data = responseData || {};
  const nestedUser =
    typeof data.user === 'object' && data.user !== null
      ? (data.user as Record<string, unknown>)
      : undefined;
  const username =
    (typeof data.username === 'string' && data.username) ||
    (typeof nestedUser?.username === 'string' && nestedUser.username) ||
    fallback.username ||
    '';

  const hasExplicitFlag = typeof data.password_generated === 'boolean';
  const passwordGenerated =
    mode === 'system'
      ? hasExplicitFlag
        ? (data.password_generated as boolean)
        : true
      : hasExplicitFlag
        ? (data.password_generated as boolean)
        : false;

  const returnedPassword =
    passwordGenerated && typeof data.password === 'string' && data.password.length > 0
      ? data.password
      : undefined;

  return {
    username,
    password: returnedPassword,
    passwordGenerated,
    role: (typeof data.role === 'string' ? data.role : undefined) || fallback.role,
    name: (typeof data.name === 'string' ? data.name : undefined) || fallback.name,
  };
}
