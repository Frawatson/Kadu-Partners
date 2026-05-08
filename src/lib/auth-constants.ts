/**
 * Auth-shared constants.
 *
 * `MIN_PASSWORD_LENGTH` is the floor enforced by the API (the auth
 * handler returns `WEAK_PASSWORD` below this). The Reset Password +
 * Settings password-change flows additionally show the
 * `<PasswordStrengthMeter>` whose 12-char rule is stricter — the
 * meter gates UI submit, the constant gates server acceptance.
 */

export const MIN_PASSWORD_LENGTH = 8;
