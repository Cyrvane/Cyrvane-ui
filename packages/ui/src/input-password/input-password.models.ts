import { type InputSize, type InputVariant } from '../utils/models';

export type PasswordStrength = 'empty' | 'weak' | 'medium' | 'strong';

/** Condition of a requirement: a regular expression or a function that receives the password. */
export type PasswordRequirementTest = RegExp | ((value: string) => boolean);

export interface PasswordRequirement {
  /** Requirement identifier; it appears in the `passwordRequirements` validation error. */
  id: string;
  /** Visible text of the requirement. */
  label: string;
  test: PasswordRequirementTest;
}

export interface PasswordRequirementState extends PasswordRequirement {
  /** The current password meets the requirement. */
  met: boolean;
}

/** Value of the `passwordRequirements` validation error. */
export interface PasswordRequirementsError {
  /** Identifiers of the unmet requirements. */
  unmet: string[];
}

export type { InputSize as InputPasswordSize, InputVariant as InputPasswordVariant };
