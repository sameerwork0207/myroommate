import { apiService } from '../../services/api.ts';
import { authService } from '../../services/auth.ts';

class AdminDashboard {
  constructor() {
    this.activeTab = 'leads';
    this.leads = [];
    this.leadsLoading = false;
    this.leadsError = '';
    
    this.users = [];
    this.usersLoading = false;
    this.usersError = '';
    this.showCreateUserForm = false;
    this.newUser = { name: '', phone: '', role: 'owner', password: '' };
    
    this.listings = [];
    this.listingsLoading = false;
    this.listingsError = '';
    
    this.leadStatusOptions = ['New', 'Contacted', 'Visit Scheduled', 'Converted', 'Dropped'];
    this.listingStatusOptions = ['pending', 'approved', 'rejected'];
    
    this.user = authService.getUser();
    this.init();
  }

  async init() {
    if (this.user?.role !== 'admin') {
      window.location.href = '/';
      return;
    }
    this.setupEventListeners();
    this.loadLeads();
  }

  setupEventListeners() {
    document.addEventListener('click', (e) => {
      if (e.target.classList.contains('tab-btn')) {
        const tab = e.target.dataset.tab;
        this.selectTab(tab);
      }
      if (e.target.classList.contains('edit-lead-status-btn')) {
        const id = e.target.dataset.id;
        const newStatus = prompt('New status:');
        if (newStatus) this.updateLeadStatus(id, newStatus);
      }
      if (e.target.classList.contains('delete-lead-btn')) {
        const id = e.target.dataset.id;
        if (confirm('Delete this lead?')) this.deleteLead(id);
      }
      if (e.target.classList.contains('create-user-btn')) {
        this.showCreateUserForm = !this.showCreateUserForm;
        this.renderUsers();
      }
      if (e.target.classList.contains('submit-user-btn')) {
        this.createUser();
      }
      if (e.target.classList.contains('delete-user-btn')) {
        const id = e.target.dataset.id;
        if (confirm('Delete this user?')) this.deleteUser(id);
      }
      if (e.target.classList.contains('update-listing-status-btn')) {
        const id = e.target.dataset.id;
        const newStatus = prompt('New status (pending/approved/rejected):');
        if (newStatus) this.updateListingStatus(id, newStatus);
      }
      if (e.target.classList.contains('delete-listing-btn')) {
        const id = e.target.dataset.id;
        if (confirm('Delete this listing?')) this.deleteListing(id);
      }
      if (e.target.classList.contains('logout-btn')) {
        this.logout();
      }
    });
  }

  async loadLeads() {
    this.leadsLoading = true;
    this.leadsError = '';

    try {
      this.leads = await apiService.get('/leads');
      this.renderLeads();
    } catch (err) {
      this.leadsError = 'Failed to load leads';
    } finally {
      this.leadsLoading = false;
    }
  }

  renderLeads() {
    const container = document.querySelector('.tab-content[data-tab="leads"]');
    if (!container) return;

    if (this.leads.length === 0) {
      container.innerHTML = '<p>No leads</p>';
      return;
    }

    container.innerHTML = `
      <table class="table">
        <tr>
          <th>Name</th>
          <th>Phone</th>
          <th>Listing</th>
          <th>Status</th>
          <th>Actions</th>
        </tr>
        ${this.leads.map(lead => `
          <tr>
            <td>${lead.name}</td>
            <td>${lead.phone}</td>
            <td>${lead.listingId?.title || 'N/A'}</td>
            <td>${lead.status}</td>
            <td>
              <button class="edit-lead-status-btn" data-id="${lead._id}">Update</button>
              <button class="delete-lead-btn" data-id="${lead._id}">Delete</button>
            </td>
          </tr>
        `).join('')}
      </table>
    `;
  }

  async updateLeadStatus(id, status) {
    try {
      await apiService.patch(`/leads/${id}`, { status });
      this.loadLeads();
    } catch (err) {
      alert('Failed to update lead status');
    }
  }

  async deleteLead(id) {
    try {
      await apiService.delete(`/leads/${id}`);
      this.leads = this.leads.filter(l => l._id !== id);
      this.renderLeads();
    } catch (err) {
      alert('Failed to delete lead');
    }
  }

  async loadUsers() {
    this.usersLoading = true;
    this.usersError = '';

    try {
      this.users = await apiService.get('/users');
      this.renderUsers();
    } catch (err) {
      this.usersError = 'Failed to load users';
    } finally {
      this.usersLoading = false;
    }
  }

  renderUsers() {
    const container = document.querySelector('.tab-content[data-tab="users"]');
    if (!container) return;

    let html = `
      <button class="create-user-btn btn btn-primary">Add User</button>
    `;

    if (this.showCreateUserForm) {
      html += `
        <div class="form-section">
          <h3>Add New User</h3>
          <div class="form-group">
            <label>Name:</label>
            <input type="text" id="newUserName" placeholder="Name">
          </div>
          <div class="form-group">
            <label>Phone:</label>
            <input type="text" id="newUserPhone" placeholder="Phone">
          </div>
          <div class="form-group">
            <label>Role:</label>
            <select id="newUserRole">
              <option>owner</option>
              <option>admin</option>
            </select>
          </div>
          <div class="form-group">
            <label>Password:</label>
            <input type="password" id="newUserPassword" placeholder="Password">
          </div>
          <button class="submit-user-btn btn btn-primary">Submit</button>
        </div>
      `;
    }

    if (this.users.length === 0) {
      html += '<p>No users</p>';
    } else {
      html += `
        <table class="table">
          <tr>
            <th>Name</th>
            <th>Phone</th>
            <th>Role</th>
            <th>Actions</th>
          </tr>
          ${this.users.map(user => `
            <tr>
              <td>${user.name}</td>
              <td>${user.phone}</td>
              <td>${user.role}</td>
              <td>
                <button class="delete-user-btn" data-id="${user._id}">Delete</button>
              </td>
            </tr>
          `).join('')}
        </table>
      `;
    }

    container.innerHTML = html;

    if (this.showCreateUserForm) {
      document.getElementById('newUserName').value = this.newUser.name;
      document.getElementById('newUserPhone').value = this.newUser.phone;
      document.getElementById('newUserRole').value = this.newUser.role;
      document.getElementById('newUserPassword').value = this.newUser.password;
    }
  }

  async createUser() {
    const name = document.getElementById('newUserName')?.value || '';
    const phone = document.getElementById('newUserPhone')?.value || '';
    const role = document.getElementById('newUserRole')?.value || 'owner';
    const password = document.getElementById('newUserPassword')?.value || '';

    if (!name || !phone || !password) {
      alert('All fields are required');
      return;
    }

    try {
      const res = await apiService.post('/users', { name, phone, role, password });
      this.users.push(res);
      this.newUser = { name: '', phone: '', role: 'owner', password: '' };
      this.showCreateUserForm = false;
      this.renderUsers();
    } catch (err) {
      alert(err?.error || 'Failed to create user');
    }
  }

  async deleteUser(id) {
    try {
      await apiService.delete(`/users/${id}`);
      this.users = this.users.filter(u => u._id !== id);
      this.renderUsers();
    } catch (err) {
      alert('Failed to delete user');
    }
  }

  async loadListings() {
    this.listingsLoading = true;
    this.listingsError = '';

    try {
      this.listings = await apiService.get('/listings');
      this.renderListings();
    } catch (err) {
      this.listingsError = 'Failed to load listings';
    } finally {
      this.listingsLoading = false;
    }
  }

  renderListings() {
    const container = document.querySelector('.tab-content[data-tab="listings"]');
    if (!container) return;

    if (this.listings.length === 0) {
      container.innerHTML = '<p>No listings</p>';
      return;
    }

    container.innerHTML = `
      <table class="table">
        <tr>
          <th>Title</th>
          <th>Owner</th>
          <th>Rent</th>
          <th>Status</th>
          <th>Actions</th>
        </tr>
        ${this.listings.map(listing => `
          <tr>
            <td>${listing.title}</td>
            <td>${listing.ownerId?.name || 'N/A'}</td>
            <td>₹${listing.rent}</td>
            <td>${listing.status}</td>
            <td>
              <button class="update-listing-status-btn" data-id="${listing._id}">Update</button>
              <button class="delete-listing-btn" data-id="${listing._id}">Delete</button>
            </td>
          </tr>
        `).join('')}
      </table>
    `;
  }

  async updateListingStatus(id, status) {
    try {
      await apiService.patch(`/listings/${id}`, { status });
      this.loadListings();
    } catch (err) {
      alert('Failed to update listing');
    }
  }

  async deleteListing(id) {
    try {
      await apiService.delete(`/listings/${id}`);
      this.listings = this.listings.filter(l => l._id !== id);
      this.renderListings();
    } catch (err) {
      alert('Failed to delete listing');
    }
  }

  selectTab(tab) {
    this.activeTab = tab;
    this.renderTabs();
    
    if (tab === 'users' && this.users.length === 0) {
      this.loadUsers();
    } else if (tab === 'listings' && this.listings.length === 0) {
      this.loadListings();
    } else if (tab === 'leads') {
      this.loadLeads();
    }
  }

  renderTabs() {
    const tabs = document.querySelectorAll('.tab-content');
    tabs.forEach(tab => {
      tab.style.display = tab.dataset.tab === this.activeTab ? 'block' : 'none';
    });
  }

  logout() {
    authService.logout();
    window.location.href = '/';
  }
}

export const adminDashboard = new AdminDashboard();
