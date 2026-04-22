import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class DashboardComponent implements OnInit {
  listings: any[] = [];
  loading = true;
  error = '';

  private api = inject(ApiService);
  authService = inject(AuthService);
  private router = inject(Router);

  get user() {
    return this.authService.user();
  }

  ngOnInit() {
    // If user is admin, redirect to admin dashboard
    if (this.user?.role === 'admin') {
      this.router.navigate(['/admin-dashboard']);
      return;
    }
    this.fetchListings();
  }

  fetchListings() {
    this.loading = true;
    this.error = '';

    const ownerId = this.user?._id;
    const endpoint = this.user?.role === 'owner' ? `/listings?ownerId=${ownerId}` : '/listings';

    this.api.get<any[]>(endpoint).subscribe({
      next: (res) => {
        this.listings = res || [];
        this.loading = false;
      },
      error: () => {
        this.error = 'Failed to load listings';
        this.loading = false;
      }
    });
  }

  deleteListing(id: string) {
    if (confirm('Are you sure you want to delete this listing?')) {
      this.api.delete(`/listings/${id}`).subscribe({
        next: () => {
          this.fetchListings();
        },
        error: () => {
          alert('Failed to delete listing');
        }
      });
    }
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/']);
  }
}
