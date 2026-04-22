import { apiService } from '../../services/api.ts';
import { authService } from '../../services/auth.ts';

class Login {
  constructor() {
    this.phone = '';
    this.password = '';
    this.error = '';
    this.setupListeners();
  }

  setupListeners() {
    const form = document.querySelector('form');
    const phoneInput = document.querySelector('input[name="phone"]');
    const passwordInput = document.querySelector('input[name="password"]');

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleLogin();
    });
  }

  async handleLogin() {
    this.error = '';
    this.phone = document.querySelector('input[name="phone"]').value;
    this.password = document.querySelector('input[name="password"]').value;

    try {
      const res = await apiService.post('/auth/login', {
        phone: this.phone,
        password: this.password
      });

      if (res.error) {
        this.showError(res.error);
        return;
      }

      authService.setToken(res.token);
      authService.setUser(res.user);
      
      // Redirect based on role
      const dashboard = res.user?.role === 'admin' ? '/admin-dashboard' : '/dashboard';
      window.location.href = dashboard;
    } catch (err) {
      this.showError('Login failed');
    }
  }

  showError(msg) {
    this.error = msg;
    const errorDiv = document.querySelector('[role="alert"]');
    if (errorDiv) {
      errorDiv.textContent = msg;
      errorDiv.style.display = 'block';
    }
  }
}

export const login = new Login();
