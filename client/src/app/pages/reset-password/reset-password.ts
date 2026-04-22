import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-reset-password',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './reset-password.html',
  styleUrl: './reset-password.css'
})
export class ResetPasswordComponent {
  phone = '';
  resetToken = '';
  newPassword = '';
  error = '';
  message = '';
  loading = false;

  private api = inject(ApiService);
  private auth = inject(AuthService);
  private router = inject(Router);

  handleReset() {
    this.error = '';
    this.message = '';
    this.loading = true;

    this.api.post<any>('/auth/reset-password', {
      phone: this.phone,
      resetToken: this.resetToken,
      newPassword: this.newPassword
    }).subscribe({
      next: (res) => {
        this.loading = false;
        this.message = 'Password reset successful. Redirecting...';
        this.auth.setToken(res.token);
        this.auth.setUser(res.user);
        setTimeout(() => {
          this.router.navigate(['/dashboard']);
        }, 1500);
      },
      error: (err) => {
        this.loading = false;
        this.error = err.error?.error || 'Failed to reset password';
      }
    });
  }
}
