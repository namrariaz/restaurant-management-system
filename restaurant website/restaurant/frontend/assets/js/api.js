// API Configuration
const API_BASE_URL = 'http://localhost:5000/api';

class API {
    constructor() {
        this.baseURL = API_BASE_URL;
        this.token = localStorage.getItem('authToken');
    }

    // Helper method for API calls
    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        
        const config = {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            }
        };

        // Add auth token if available
        if (this.token) {
            config.headers['Authorization'] = `Bearer ${this.token}`;
        }

        try {
            const response = await fetch(url, config);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'API request failed');
            }

            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    // Set auth token
    setToken(token) {
        this.token = token;
        localStorage.setItem('authToken', token);
    }

    // Clear auth token
    clearToken() {
        this.token = null;
        localStorage.removeItem('authToken');
    }

    // Auth endpoints
    async login(email, password) {
        const response = await this.request('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });

        if (response.success && response.data.token) {
            this.setToken(response.data.token);
        }

        return response;
    }

    async register(userData) {
        const response = await this.request('/auth/register', {
            method: 'POST',
            body: JSON.stringify(userData)
        });

        if (response.success && response.data.token) {
            this.setToken(response.data.token);
        }

        return response;
    }

    async logout() {
        this.clearToken();
        return { success: true };
    }

    // User endpoints
    async getUserProfile() {
        return await this.request('/users/profile');
    }

    async updateProfile(userData) {
        return await this.request('/users/profile', {
            method: 'PUT',
            body: JSON.stringify(userData)
        });
    }

    async updatePreferences(preferences) {
        return await this.request('/users/preferences', {
            method: 'PUT',
            body: JSON.stringify(preferences)
        });
    }

    async changePassword(currentPassword, newPassword) {
        return await this.request('/users/change-password', {
            method: 'PUT',
            body: JSON.stringify({ currentPassword, newPassword })
        });
    }

    // Address endpoints
    async addAddress(addressData) {
        return await this.request('/users/addresses', {
            method: 'POST',
            body: JSON.stringify(addressData)
        });
    }

    async updateAddress(addressId, addressData) {
        return await this.request(`/users/addresses/${addressId}`, {
            method: 'PUT',
            body: JSON.stringify(addressData)
        });
    }

    async deleteAddress(addressId) {
        return await this.request(`/users/addresses/${addressId}`, {
            method: 'DELETE'
        });
    }

    // Menu endpoints
    async getMenuItems(category = null) {
        const query = category ? `?category=${category}` : '';
        return await this.request(`/menu${query}`);
    }

    async searchMenu(query) {
        return await this.request(`/menu/search?q=${query}`);
    }

    // Order endpoints
    async createOrder(orderData) {
        return await this.request('/orders', {
            method: 'POST',
            body: JSON.stringify(orderData)
        });
    }

    async getOrders() {
        return await this.request('/orders');
    }

    async getOrderDetails(orderNumber) {
        return await this.request(`/orders/${orderNumber}`);
    }

    async cancelOrder(orderNumber) {
        return await this.request(`/orders/${orderNumber}/cancel`, {
            method: 'PUT'
        });
    }

    // Promo code validation (frontend only for now)
    async validatePromoCode(code) {
        // This would typically be a backend call
        const promoCodes = {
            'TASTY10': { discount: 0.10, description: '10% off', minOrder: 20 },
            'WELCOME20': { discount: 0.20, description: '20% off for new users', minOrder: 30 },
            'FREESHIP': { discount: 5, description: 'Free delivery', type: 'delivery', minOrder: 25 }
        };

        const promo = promoCodes[code.toUpperCase()];
        
        if (!promo) {
            return {
                success: false,
                error: 'Invalid promo code'
            };
        }

        return {
            success: true,
            data: promo
        };
    }
}

// Initialize API instance
const api = new API();

// Export for use in other files
window.api = api;