import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class LoginComponent {
  phone = '';
  password = '';
  error = '';

  private api = inject(ApiService);
  private auth = inject(AuthService);
  private router = inject(Router);

  handleLogin() {
    this.error = '';

    this.api.post<{token: string, user: any}>('/auth/login', {
      phone: this.phone,
      password: this.password
    }).subscribe({
      next: (res) => {
        this.auth.setToken(res.token);
        this.auth.setUser(res.user);
        // Redirect based on user role
        const dashboard = res.user?.role === 'admin' ? '/admin-dashboard' : '/dashboard';
        this.router.navigate([dashboard]);
      },
      error: (err) => {
        this.error = err.error?.error || 'Login failed';
      }
    });
  }
}
