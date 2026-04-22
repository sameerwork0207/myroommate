import { authService } from '../../services/auth.ts';

class Navbar {
  constructor() {
    this.user = authService.getUser();
    this.setupNavbar();
    this.setupListeners();
  }

  setupNavbar() {
    const nav = document.querySelector('nav');
    if (this.user) {
      const dashboard = this.user.role === 'admin' ? '/admin-dashboard' : '/dashboard';
      nav.innerHTML = `
        <div class="nav-brand">MyRoommate</div>
        <div class="nav-links">
          <a href="/">Browse Listings</a>
          <a href="${dashboard}">${this.user.role === 'admin' ? 'Admin Dashboard' : 'Dashboard'}</a>
          <span class="nav-user">(${this.user.role})</span>
          <button class="logout-btn">Logout</button>
        </div>
      `;
    } else {
      nav.innerHTML = `
        <div class="nav-brand">MyRoommate</div>
        <div class="nav-links">
          <a href="/">Browse Listings</a>
          <a href="/login" class="btn btn-primary">Login</a>
        </div>
      `;
    }
  }

  setupListeners() {
    const logoutBtn = document.querySelector('.logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        authService.logout();
        window.location.href = '/';
      });
    }
  }
}

export const navbar = new Navbar();
