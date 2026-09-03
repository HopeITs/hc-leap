import { z } from 'zod';

export const PASSWORD_MIN_LENGTH = 9;
export const PASSWORD_MAX_LENGTH = 128;

export const accountNameSchema = z.string().trim().min(2).max(80)
  .regex(/^[\p{L}\p{M}'’ -]+$/u);
export const usernameSchema = z.string().trim().toLowerCase()
  .regex(/^[a-z0-9_]{3,40}$/);
export const accountEmailSchema = z.email().trim().toLowerCase().max(254);
export const accountPhoneSchema = z.string().trim().max(24)
  .refine(value => value === '' || /^\+?[0-9() -]{7,24}$/.test(value));
export const accountPasswordSchema = z.string().min(PASSWORD_MIN_LENGTH).max(PASSWORD_MAX_LENGTH)
  .refine(value => value.trim().length >= PASSWORD_MIN_LENGTH);

