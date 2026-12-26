// confirm-password.validator.ts (separate file)
import { AbstractControl, ValidationErrors } from '@angular/forms';

export function ConfirmPasswordValidator(control: AbstractControl): ValidationErrors | null {
  const password = control.get('contactPassword').value;
  const confirmPassword = control.get('confirmPassword').value;
  if (password !== confirmPassword) {
    return { 'passwordMismatch': true };
  }
  return null;
}
