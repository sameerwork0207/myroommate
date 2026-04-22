import { apiService } from '../../services/api.ts';

class ForgotPassword {
  constructor() {
    this.phone = '';
    this.message = '';
    this.error = '';
    this.loading = false;
    this.setupListeners();
  }

  setupListeners() {
    const form = document.querySelector('form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleSubmit();
      });
    }
  }

  async handleSubmit() {
    this.message = '';
    this.error = '';
    this.loading = true;
    this.phone = document.querySelector('input[name="phone"]')?.value || '';

    try {
      const res = await apiService.post('/auth/forgot-password', { phone: this.phone });
      this.loading = false;
      this.message = res.message;
      if (res.resetToken) {
        this.message += ` (Dev Token: ${res.resetToken})`;
      }
      this.showMessage();
    } catch (err) {
      this.loading = false;
      this.error = err?.error || 'Failed to process request';
      this.showError();
    }
  }

  showMessage() {
    const msgDiv = document.querySelector('.message');
    if (msgDiv) {
      msgDiv.textContent = this.message;
      msgDiv.style.display = 'block';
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

export const forgotPassword = new ForgotPassword();
