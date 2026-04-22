class Api {
  constructor() {
    this.apiUrl = 'http://localhost:5000/api';
  }

  get(endpoint) {
    return fetch(`${this.apiUrl}${endpoint}`, {
      headers: { 'Authorization': `Bearer ${this.getToken()}` }
    }).then(res => res.json());
  }

  post(endpoint, data) {
    return fetch(`${this.apiUrl}${endpoint}`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.getToken()}`
      },
      body: JSON.stringify(data)
    }).then(res => res.json());
  }

  patch(endpoint, data) {
    return fetch(`${this.apiUrl}${endpoint}`, {
      method: 'PATCH',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.getToken()}`
      },
      body: JSON.stringify(data)
    }).then(res => res.json());
  }

  delete(endpoint) {
    return fetch(`${this.apiUrl}${endpoint}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${this.getToken()}` }
    }).then(res => res.json());
  }

  getToken() {
    return localStorage.getItem('token') || '';
  }
}

export const apiService = new Api();
