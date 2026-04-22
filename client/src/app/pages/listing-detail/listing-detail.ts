import { apiService } from '../../services/api.ts';

class ListingDetail {
  constructor() {
    this.listing = null;
    this.loading = true;
    this.error = '';
    this.inquiryLoading = false;
    this.inquiryMessage = '';
    this.inquiry = { name: '', phone: '' };
    this.init();
  }

  async init() {
    const urlParts = window.location.pathname.split('/');
    const id = urlParts[urlParts.length - 1];
    
    if (id) {
      await this.fetchListing(id);
    } else {
      this.error = 'No listing ID provided';
      this.loading = false;
    }

    this.setupListeners();
  }

  setupListeners() {
    const inquiryForm = document.querySelector('.inquiry-form');
    if (inquiryForm) {
      inquiryForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleInquiry();
      });
    }
  }

  async fetchListing(id) {
    this.loading = true;
    this.error = '';

    try {
      this.listing = await apiService.get(`/listings/${id}`);
      this.renderListing();
    } catch (err) {
      this.error = 'Failed to load listing details';
    } finally {
      this.loading = false;
    }
  }

  renderListing() {
    const container = document.querySelector('.listing-details');
    if (!container || !this.listing) return;

    container.innerHTML = `
      <div class="listing-header">
        <h1>${this.listing.title}</h1>
        <p class="listing-rent"><strong>₹${this.listing.rent}/month</strong></p>
      </div>

      <div class="listing-info">
        <p><strong>Location:</strong> ${this.listing.location}</p>
        <p><strong>Description:</strong> ${this.listing.description || 'No description'}</p>
        <p><strong>Amenities:</strong> ${this.listing.amenities?.join(', ') || 'None'}</p>
        <p><strong>Status:</strong> ${this.listing.status}</p>
      </div>
    `;
  }

  async handleInquiry() {
    if (!this.listing?._id) return;

    this.inquiryLoading = true;
    this.error = '';
    this.inquiryMessage = '';

    const name = document.querySelector('input[name="name"]')?.value || '';
    const phone = document.querySelector('input[name="phone"]')?.value || '';

    try {
      await apiService.post('/leads', {
        name: name,
        phone: phone,
        listingId: this.listing._id
      });

      this.inquiryLoading = false;
      this.inquiryMessage = 'Inquiry submitted. The admin team will review it and connect you with the right owner.';
      document.querySelector('.inquiry-form').reset();
      this.showSuccessMessage();
    } catch (err) {
      this.inquiryLoading = false;
      this.error = err?.error || 'Failed to submit inquiry';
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

  showSuccessMessage() {
    const msgDiv = document.querySelector('.success-message');
    if (msgDiv) {
      msgDiv.textContent = this.inquiryMessage;
      msgDiv.style.display = 'block';
    }
  }
}

export const listingDetail = new ListingDetail();
