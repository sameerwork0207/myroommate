import { apiService } from '../../services/api.ts';

class Home {
  constructor() {
    this.listings = [];
    this.loading = true;
    this.error = '';
    this.filters = {
      search: '',
      minRent: '',
      maxRent: ''
    };
    this.init();
  }

  async init() {
    this.fetchListings();
    this.setupSearch();
  }

  setupSearch() {
    const searchBtn = document.querySelector('.search-btn');
    if (searchBtn) {
      searchBtn.addEventListener('click', () => {
        this.filters.search = document.querySelector('input[name="search"]')?.value || '';
        this.filters.minRent = document.querySelector('input[name="minRent"]')?.value || '';
        this.filters.maxRent = document.querySelector('input[name="maxRent"]')?.value || '';
        this.fetchListings();
      });
    }
  }

  async fetchListings() {
    this.loading = true;
    this.error = '';

    try {
      const params = new URLSearchParams();
      params.append('status', 'approved');

      if (this.filters.search) params.append('search', this.filters.search);
      if (this.filters.minRent) params.append('minRent', this.filters.minRent);
      if (this.filters.maxRent) params.append('maxRent', this.filters.maxRent);

      const queryString = params.toString();
      const endpoint = queryString ? `/listings?${queryString}` : '/listings';
      
      const res = await apiService.get(endpoint);
      this.listings = res || [];
      this.renderListings();
    } catch (err) {
      this.error = 'Failed to load listings';
      this.showError();
    } finally {
      this.loading = false;
    }
  }

  renderListings() {
    const container = document.querySelector('.listings-container');
    if (!container) return;

    if (this.listings.length === 0) {
      container.innerHTML = '<p>No listings available</p>';
      return;
    }

    container.innerHTML = this.listings.map(listing => `
      <div class="listing-item">
        <h3>${listing.title}</h3>
        <p><strong>₹${listing.rent}/month</strong></p>
        <p>${listing.location}</p>
        <p class="amenities">${listing.amenities?.join(', ') || 'No amenities'}</p>
        <a href="/listing/${listing._id}" class="btn btn-primary">View & Send Inquiry</a>
      </div>
    `).join('');
  }

  showError() {
    const errorDiv = document.querySelector('.error-message');
    if (errorDiv) {
      errorDiv.textContent = this.error;
      errorDiv.style.display = 'block';
    }
  }
}

export const home = new Home();
