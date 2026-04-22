import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-listing-detail',
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './listing-detail.html',
  styleUrl: './listing-detail.css'
})
export class ListingDetailComponent implements OnInit {
  listing: any = null;
  loading = true;
  error = '';
  inquiryLoading = false;
  inquiryMessage = '';

  inquiry = {
    name: '',
    phone: ''
  };

  private api = inject(ApiService);
  private route = inject(ActivatedRoute);

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.fetchListing(id);
    } else {
      this.error = 'No listing ID provided';
      this.loading = false;
    }
  }

  fetchListing(id: string) {
    this.api.get<any>(`/listings/${id}`).subscribe({
      next: (res) => {
        this.listing = res;
        this.loading = false;
      },
      error: () => {
        this.error = 'Failed to load listing details';
        this.loading = false;
      }
    });
  }

  handleInquiry() {
    if (!this.listing?._id) {
      return;
    }

    this.inquiryLoading = true;
    this.error = '';
    this.inquiryMessage = '';

    this.api.post('/leads', {
      name: this.inquiry.name,
      phone: this.inquiry.phone,
      listingId: this.listing._id
    }).subscribe({
      next: () => {
        this.inquiryLoading = false;
        this.inquiryMessage = 'Inquiry submitted. The admin team will review it and connect you with the right owner.';
        this.inquiry = { name: '', phone: '' };
      },
      error: (err) => {
        this.inquiryLoading = false;
        this.error = err.error?.error || 'Failed to submit inquiry';
      }
    });
  }
}
