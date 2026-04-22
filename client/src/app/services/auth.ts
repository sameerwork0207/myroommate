class Auth {
  constructor() {
    this.TOKEN_KEY = 'token';
    this.USER_KEY = 'user';
    this.user = null;
    this.loadUser();
  }

  setToken(token) {
    localStorage.setItem(this.TOKEN_KEY, token);
  }

  getToken() {
    return localStorage.getItem(this.TOKEN_KEY) || null;
  }

  setUser(user) {
    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
    this.user = user;
  }

  getUser() {
    return this.user;
  }

  loadUser() {
    const userJson = localStorage.getItem(this.USER_KEY);
    if (userJson) {
      try {
        this.user = JSON.parse(userJson);
      } catch (e) {
        this.logout();
      }
    }
  }

  isAuthenticated() {
    return !!this.getToken();
  }

  logout() {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    this.user = null;
  }
}

export const authService = new Auth();
