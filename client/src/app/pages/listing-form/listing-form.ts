import { apiService } from '../../services/api.ts';

class ListingForm {
  constructor() {
    this.isEditMode = false;
    this.listingId = null;
    this.loading = false;
    this.error = '';
    this.formData = {
      title: '',
      rent: '',
      location: '',
      amenities: '',
      images: ''
    };
    this.init();
  }

  async init() {
    const urlParams = new URLSearchParams(window.location.search);
    this.listingId = window.location.pathname.match(/edit\/([^\/]+)/) ? window.location.pathname.match(/edit\/([^\/]+)/)[1] : null;
    
    if (this.listingId) {
      this.isEditMode = true;
      this.fetchListing();
    }
    
    this.setupEventListeners();
  }

  setupEventListeners() {
    const form = document.querySelector('form');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleSubmit();
    });
  }

  async fetchListing() {
    this.loading = true;
    try {
      const res = await apiService.get(`/listings/${this.listingId}`);
      this.formData = {
        title: res.title,
        rent: res.rent,
        location: res.location || '',
        amenities: res.amenities ? res.amenities.join(', ') : '',
        images: res.images ? res.images.join(', ') : ''
      };
      this.populateForm();
    } catch (err) {
      this.error = 'Failed to load listing';
      this.showError();
    } finally {
      this.loading = false;
    }
  }

  populateForm() {
    document.querySelector('input[name="title"]').value = this.formData.title;
    document.querySelector('input[name="rent"]').value = this.formData.rent;
    document.querySelector('input[name="location"]').value = this.formData.location;
    document.querySelector('input[name="amenities"]').value = this.formData.amenities;
    document.querySelector('input[name="images"]').value = this.formData.images;
  }

  async handleSubmit() {
    this.loading = true;
    this.error = '';

    this.formData.title = document.querySelector('input[name="title"]').value;
    this.formData.rent = document.querySelector('input[name="rent"]').value;
    this.formData.location = document.querySelector('input[name="location"]').value;
    this.formData.amenities = document.querySelector('input[name="amenities"]').value;
    this.formData.images = document.querySelector('input[name="images"]').value;

    const payload = {
      title: this.formData.title,
      rent: Number(this.formData.rent),
      location: this.formData.location,
      amenities: this.formData.amenities.split(',').map(a => a.trim()).filter(a => a),
      images: this.formData.images.split(',').map(a => a.trim()).filter(a => a)
    };

    try {
      if (this.isEditMode) {
        await apiService.patch(`/listings/${this.listingId}`, payload);
      } else {
        await apiService.post('/listings', payload);
      }
      window.location.href = '/dashboard';
    } catch (err) {
      this.error = 'Failed to save listing';
      this.showError();
    } finally {
      this.loading = false;
    }
  }

  showError() {
    const errorDiv = document.querySelector('[role="alert"]');
    if (errorDiv) {
      errorDiv.textContent = this.error;
      errorDiv.style.display = 'block';
    }
  }
}

export const listingForm = new ListingForm();
