import { apiService } from '../../services/api.ts';
import { authService } from '../../services/auth.ts';

class Signup {
  constructor() {
    this.name = '';
    this.phone = '';
    this.password = '';
    this.error = '';
    this.setupListeners();
  }

  setupListeners() {
    const form = document.querySelector('form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleSignup();
      });
    }
  }

  async handleSignup() {
    this.error = '';
    this.name = document.querySelector('input[name="name"]')?.value || '';
    this.phone = document.querySelector('input[name="phone"]')?.value || '';
    this.password = document.querySelector('input[name="password"]')?.value || '';

    try {
      const res = await apiService.post('/auth/signup', {
        name: this.name,
        phone: this.phone,
        password: this.password,
        role: 'owner'
      });

      authService.setToken(res.token);
      authService.setUser(res.user);
      window.location.href = '/dashboard';
    } catch (err) {
      this.error = err?.error || 'Signup failed';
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

export const signup = new Signup();
