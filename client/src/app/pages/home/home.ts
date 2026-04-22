import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-home',
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './home.html',
  styleUrl: './home.css'
})
export class HomeComponent implements OnInit {
  listings: any[] = [];
  loading = true;
  error = '';

  filters = {
    search: '',
    minRent: '',
    maxRent: ''
  };

  private api = inject(ApiService);

  ngOnInit() {
    this.fetchListings();
  }

  fetchListings() {
    this.loading = true;
    this.error = '';

    const params = new URLSearchParams();
    params.append('status', 'approved');

    if (this.filters.search) params.append('search', this.filters.search);
    if (this.filters.minRent) params.append('minRent', this.filters.minRent);
    if (this.filters.maxRent) params.append('maxRent', this.filters.maxRent);

    const queryString = params.toString();
    const endpoint = queryString ? `/listings?${queryString}` : '/listings';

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
}
