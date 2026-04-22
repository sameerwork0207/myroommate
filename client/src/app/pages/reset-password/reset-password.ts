import { apiService } from '../../services/api.ts';
import { authService } from '../../services/auth.ts';

class ResetPassword {
  constructor() {
    this.phone = '';
    this.resetToken = '';
    this.newPassword = '';
    this.error = '';
    this.message = '';
    this.loading = false;
    this.setupListeners();
  }

  setupListeners() {
    const form = document.querySelector('form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleReset();
      });
    }
  }

  async handleReset() {
    this.error = '';
    this.message = '';
    this.loading = true;

    this.phone = document.querySelector('input[name="phone"]')?.value || '';
    this.resetToken = document.querySelector('input[name="resetToken"]')?.value || '';
    this.newPassword = document.querySelector('input[name="newPassword"]')?.value || '';

    try {
      const res = await apiService.post('/auth/reset-password', {
        phone: this.phone,
        resetToken: this.resetToken,
        newPassword: this.newPassword
      });

      this.loading = false;
      this.message = 'Password reset successful. Redirecting...';
      authService.setToken(res.token);
      authService.setUser(res.user);
      
      setTimeout(() => {
        window.location.href = '/dashboard';
      }, 1500);
    } catch (err) {
      this.loading = false;
      this.error = err?.error || 'Failed to reset password';
      this.showError();
    }
  }

  showError() {
    const errorDiv = document.querySelector('.error-message');
    if (errorDiv) {
      errorDiv.textContent = this.error;
      errorDiv.style.display = 'block';
    }
  }
}

export const resetPassword = new ResetPassword();
