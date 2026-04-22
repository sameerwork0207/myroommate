import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-admin-dashboard',
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-dashboard.html',
  styleUrl: './admin-dashboard.css'
})
export class AdminDashboardComponent implements OnInit {
  activeTab: 'leads' | 'users' | 'listings' = 'leads';

  // Leads
  leads: any[] = [];
  leadsLoading = false;
  leadsError = '';
  editingLeadId: string | null = null;
  leadStatusOptions = ['New', 'Contacted', 'Visit Scheduled', 'Converted', 'Dropped'];

  // Users
  users: any[] = [];
  usersLoading = false;
  usersError = '';
  showCreateUserForm = false;
  newUser = {
    name: '',
    phone: '',
    role: 'owner',
    password: ''
  };

  // Listings
  listings: any[] = [];
  listingsLoading = false;
  listingsError = '';
  listingStatusOptions = ['pending', 'approved', 'rejected'];

  private api = inject(ApiService);
  authService = inject(AuthService);
  private router = inject(Router);

  get user() {
    return this.authService.user();
  }

  ngOnInit() {
    if (this.user?.role !== 'admin') {
      this.router.navigate(['/']);
      return;
    }
    this.loadLeads();
  }

  // ===== LEADS =====
  loadLeads() {
    this.leadsLoading = true;
    this.leadsError = '';
    this.api.get<any[]>('/leads').subscribe({
      next: (res) => {
        this.leads = res || [];
        this.leadsLoading = false;
      },
      error: () => {
        this.leadsError = 'Failed to load leads';
        this.leadsLoading = false;
      }
    });
  }

  updateLeadStatus(lead: any, status: string) {
    this.api.patch(`/leads/${lead._id}`, { status }).subscribe({
      next: () => {
        lead.status = status;
        this.editingLeadId = null;
      },
      error: () => alert('Failed to update lead status')
    });
  }

  deleteLead(id: string) {
    if (confirm('Delete this lead?')) {
      this.api.delete(`/leads/${id}`).subscribe({
        next: () => {
          this.leads = this.leads.filter(l => l._id !== id);
        },
        error: () => alert('Failed to delete lead')
      });
    }
  }

  // ===== USERS =====
  loadUsers() {
    this.usersLoading = true;
    this.usersError = '';
    this.api.get<any[]>('/users').subscribe({
      next: (res) => {
        this.users = res || [];
        this.usersLoading = false;
      },
      error: () => {
        this.usersError = 'Failed to load users';
        this.usersLoading = false;
      }
    });
  }

  createUser() {
    if (!this.newUser.name || !this.newUser.phone || !this.newUser.password) {
      alert('All fields are required');
      return;
    }

    this.api.post('/users', this.newUser).subscribe({
      next: (res) => {
        this.users.push(res);
        this.newUser = { name: '', phone: '', role: 'owner', password: '' };
        this.showCreateUserForm = false;
      },
      error: (err) => alert(err.error?.error || 'Failed to create user')
    });
  }

  deleteUser(id: string) {
    if (confirm('Delete this user?')) {
      this.api.delete(`/users/${id}`).subscribe({
        next: () => {
          this.users = this.users.filter(u => u._id !== id);
        },
        error: () => alert('Failed to delete user')
      });
    }
  }

  // ===== LISTINGS =====
  loadListings() {
    this.listingsLoading = true;
    this.listingsError = '';
    this.api.get<any[]>('/listings').subscribe({
      next: (res) => {
        this.listings = res || [];
        this.listingsLoading = false;
      },
      error: () => {
        this.listingsError = 'Failed to load listings';
        this.listingsLoading = false;
      }
    });
  }

  updateListingStatus(listingId: string, status: string) {
    this.api.patch(`/listings/${listingId}`, { status }).subscribe({
      next: () => {
        const listing = this.listings.find(l => l._id === listingId);
        if (listing) listing.status = status;
      },
      error: () => alert('Failed to update listing')
    });
  }

  deleteListing(id: string) {
    if (confirm('Delete this listing?')) {
      this.api.delete(`/listings/${id}`).subscribe({
        next: () => {
          this.listings = this.listings.filter(l => l._id !== id);
        },
        error: () => alert('Failed to delete listing')
      });
    }
  }

  selectTab(tab: 'leads' | 'users' | 'listings') {
    this.activeTab = tab;
    if (tab === 'users' && this.users.length === 0) {
      this.loadUsers();
    } else if (tab === 'listings' && this.listings.length === 0) {
      this.loadListings();
    } else if (tab === 'leads') {
      this.loadLeads();
    }
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/']);
  }
}
