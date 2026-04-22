import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-signup',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './signup.html',
  styleUrl: './signup.css'
})
export class SignupComponent {
  name = '';
  phone = '';
  password = '';
  error = '';

  private api = inject(ApiService);
  private auth = inject(AuthService);
  private router = inject(Router);

  handleSignup() {
    this.error = '';

    this.api.post<{token: string, user: any}>('/auth/signup', {
      name: this.name,
      phone: this.phone,
      password: this.password,
      role: 'owner'
    }).subscribe({
      next: (res) => {
        this.auth.setToken(res.token);
        this.auth.setUser(res.user);
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.error = err.error?.error || 'Signup failed';
      }
    });
  }
}
