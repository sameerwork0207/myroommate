import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-listing-form',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './listing-form.html',
  styleUrl: './listing-form.css'
})
export class ListingFormComponent implements OnInit {
  isEditMode = false;
  listingId: string | null = null;
  loading = false;
  error = '';

  formData = {
    title: '',
    rent: '',
    location: '',
    amenities: '',
    images: ''
  };

  private api = inject(ApiService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  ngOnInit() {
    this.listingId = this.route.snapshot.paramMap.get('id');
    if (this.listingId) {
      this.isEditMode = true;
      this.fetchListing();
    }
  }

  fetchListing() {
    this.loading = true;
    this.api.get<any>(`/listings/${this.listingId}`).subscribe({
      next: (data) => {
        this.formData = {
          title: data.title,
          rent: data.rent,
          location: data.location || '',
          amenities: data.amenities ? data.amenities.join(', ') : '',
          images: data.images ? data.images.join(', ') : ''
        };
        this.loading = false;
      },
      error: () => {
        this.error = 'Failed to load listing';
        this.loading = false;
      }
    });
  }

  handleSubmit() {
    this.loading = true;
    this.error = '';

    const payload = {
      title: this.formData.title,
      rent: Number(this.formData.rent),
      location: this.formData.location,
      amenities: this.formData.amenities.split(',').map((a) => a.trim()).filter((a) => a),
      images: this.formData.images.split(',').map((a) => a.trim()).filter((a) => a)
    };

    const request = this.isEditMode
      ? this.api.patch(`/listings/${this.listingId}`, payload)
      : this.api.post('/listings', payload);

    request.subscribe({
      next: () => {
        this.loading = false;
        this.router.navigate(['/dashboard']);
      },
      error: (err: any) => {
        this.error = err.error?.error || 'Failed to save listing';
        this.loading = false;
      }
    });
  }
}
