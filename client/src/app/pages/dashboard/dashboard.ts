import { apiService } from '../../services/api.ts';
import { authService } from '../../services/auth.ts';

class Dashboard {
  constructor() {
    this.listings = [];
    this.loading = true;
    this.error = '';
    this.user = authService.getUser();
    this.init();
  }

  async init() {
    if (this.user?.role === 'admin') {
      window.location.href = '/admin-dashboard';
      return;
    }
    this.setupEventListeners();
    this.fetchListings();
  }

  setupEventListeners() {
    document.addEventListener('click', (e) => {
      if (e.target.classList.contains('delete-btn')) {
        const id = e.target.dataset.id;
        this.deleteListing(id);
      }
      if (e.target.classList.contains('edit-btn')) {
        const id = e.target.dataset.id;
        window.location.href = `/listing/edit/${id}`;
      }
      if (e.target.classList.contains('logout-btn')) {
        this.logout();
      }
    });
  }

  async fetchListings() {
    this.loading = true;
    this.error = '';

    try {
      const ownerId = this.user?._id;
      const endpoint = `/listings?ownerId=${ownerId}`;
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
    const container = document.querySelector('.listings-grid');
    if (!container) return;

    if (this.listings.length === 0) {
      container.innerHTML = '<p>No listings yet.</p>';
      return;
    }

    container.innerHTML = this.listings.map(listing => `
      <div class="listing-card">
        <h3>${listing.title}</h3>
        <p>₹${listing.rent}/month</p>
        <p>${listing.location}</p>
        <div class="actions">
          <button class="edit-btn" data-id="${listing._id}">Edit</button>
          <button class="delete-btn" data-id="${listing._id}">Delete</button>
        </div>
      </div>
    `).join('');
  }

  deleteListing(id) {
    if (!confirm('Delete this listing?')) return;

    apiService.delete(`/listings/${id}`).then(() => {
      this.fetchListings();
    }).catch(() => {
      alert('Failed to delete');
    });
  }

  showError() {
    const errorDiv = document.querySelector('.error-message');
    if (errorDiv) {
      errorDiv.textContent = this.error;
      errorDiv.style.display = 'block';
    }
  }

  logout() {
    authService.logout();
    window.location.href = '/';
  }
}

export const dashboard = new Dashboard();
