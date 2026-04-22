import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-forgot-password',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './forgot-password.html',
  styleUrl: './forgot-password.css'
})
export class ForgotPasswordComponent {
  phone = '';
  message = '';
  error = '';
  loading = false;

  private api = inject(ApiService);

  handleSubmit() {
    this.message = '';
    this.error = '';
    this.loading = true;

    this.api.post<{message: string, resetToken?: string}>('/auth/forgot-password', { phone: this.phone })
      .subscribe({
        next: (res) => {
          this.loading = false;
          this.message = res.message;
          // In dev mode, display token since no SMS is set up
          if (res.resetToken) {
             this.message += ` (Dev Token: ${res.resetToken})`;
          }
        },
        error: (err) => {
          this.loading = false;
          this.error = err.error?.error || 'Failed to process request';
        }
      });
  }
}
