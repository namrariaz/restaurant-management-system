// Validation Functions
function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

function validatePhone(phone) {
    const re = /^[\d\s\-\+\(\)]+$/;
    return re.test(phone) && phone.length >= 10;
}

function validatePassword(password) {
    return password.length >= 8;
}

function showError(inputId, message) {
    const input = document.getElementById(inputId);
    const errorElement = input.parentElement.querySelector('.error-message');
    if(errorElement) {
        errorElement.textContent = message;
        input.classList.add('error');
    }
}

function clearError(inputId) {
    const input = document.getElementById(inputId);
    const errorElement = input.parentElement.querySelector('.error-message');
    if(errorElement) {
        errorElement.textContent = '';
        input.classList.remove('error');
    }
}

// Toast notification function
function showToast(message, type = 'success') {
    const toastContainer = document.getElementById('toast-container');
    
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const icon = {
        success: 'bx-check-circle',
        error: 'bx-error-circle',
        warning: 'bx-error',
        info: 'bx-info-circle'
    };
    
    toast.innerHTML = `
        <i class='bx ${icon[type]}'></i>
        <span>${message}</span>
        <button class="toast-close" onclick="this.parentElement.remove()">
            <i class='bx bx-x'></i>
        </button>
    `;
    
    toastContainer.appendChild(toast);
    
    // Trigger animation
    setTimeout(() => {
        toast.classList.add('show');
    }, 100);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 5000);
}

// Authentication Management
class AuthManager {
    constructor() {
        this.users = JSON.parse(localStorage.getItem('users')) || [];
        this.currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;
        this.init();
    }

    init() {
        this.checkAuth();
        this.setupEventListeners();
    }

    checkAuth() {
        const loginLink = document.getElementById('login-link');
        const userDropdown = document.getElementById('user-dropdown');
        const userName = document.getElementById('user-name');
        
        if (this.currentUser && loginLink) {
            userName.textContent = this.currentUser.firstname || 'Profile';
            loginLink.href = '#';
            
            // Add dropdown toggle
            loginLink.addEventListener('click', (e) => {
                e.preventDefault();
                userDropdown.classList.toggle('show');
            });
        }
    }

    setupEventListeners() {
        // Login form
        const loginForm = document.getElementById('login-form');
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => this.handleLogin(e));
        }

        // Register form
        const registerForm = document.getElementById('register-form');
        if (registerForm) {
            registerForm.addEventListener('submit', (e) => this.handleRegister(e));
            
            // Password strength indicator
            const passwordInput = registerForm.querySelector('#password');
            if (passwordInput) {
                passwordInput.addEventListener('input', (e) => this.checkPasswordStrength(e.target.value));
            }
        }

        // Logout button
        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', (e) => this.handleLogout(e));
        }

        // Personal info form
        const personalInfoForm = document.getElementById('personal-info-form');
        if (personalInfoForm && this.currentUser) {
            this.loadUserData();
            personalInfoForm.addEventListener('submit', (e) => this.updatePersonalInfo(e));
        }

        // Security form
        const securityForm = document.getElementById('security-form');
        if (securityForm) {
            securityForm.addEventListener('submit', (e) => this.changePassword(e));
        }

        // Preferences form
        const preferencesForm = document.getElementById('preferences-form');
        if (preferencesForm) {
            preferencesForm.addEventListener('submit', (e) => this.updatePreferences(e));
        }

        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            const userDropdown = document.getElementById('user-dropdown');
            if (userDropdown && !e.target.closest('.nav__user')) {
                userDropdown.classList.remove('show');
            }
        });

        // Password toggle
        document.querySelectorAll('.toggle-password').forEach(toggle => {
            toggle.addEventListener('click', function() {
                const input = document.getElementById(this.dataset.target);
                if(input.type === 'password') {
                    input.type = 'text';
                    this.classList.remove('bx-hide');
                    this.classList.add('bx-show');
                } else {
                    input.type = 'password';
                    this.classList.remove('bx-show');
                    this.classList.add('bx-hide');
                }
            });
        });
    } 

async handleLogin(e) {
    e.preventDefault();
    const form = e.target;
    const submitBtn = form.querySelector('button[type="submit"]');
    
    // Clear previous errors
    form.querySelectorAll('.error-message').forEach(el => el.textContent = '');
    
    const email = form.email.value.trim();
    const password = form.password.value;
    const remember = form.remember.checked;
    
    // Validate
    if (!validateEmail(email)) {
        showError('email', 'Please enter a valid email address');
        return;
    }
    
    // Show loading
    submitBtn.classList.add('loading');
    
    try {
        const response = await api.login(email, password);
        
        if (response.success) {
            this.currentUser = response.data.user;
            localStorage.setItem('currentUser', JSON.stringify(response.data.user));
            
            if (remember) {
                localStorage.setItem('rememberedEmail', email);
            }
            
            showToast('Login successful! Redirecting...', 'success');
            
            // Redirect
            const redirectUrl = localStorage.getItem('redirectUrl') || 'index.html';
            localStorage.removeItem('redirectUrl');
            setTimeout(() => {
                window.location.href = redirectUrl;
            }, 1500);
        }
    } catch (error) {
        submitBtn.classList.remove('loading');
        showError('password', error.message || 'Invalid email or password');
        showToast(error.message || 'Login failed', 'error');
    }
}

async handleRegister(e) {
    e.preventDefault();
    const form = e.target;
    const submitBtn = form.querySelector('button[type="submit"]');
    
    // Clear previous errors
    form.querySelectorAll('.error-message').forEach(el => el.textContent = '');
    form.querySelectorAll('input').forEach(input => input.classList.remove('error'));
    
    // Get form data
    const formData = {
        firstname: form.firstname.value.trim(),
        lastname: form.lastname.value.trim(),
        email: form.email.value.trim(),
        phone: form.phone.value.trim(),
        password: form.password.value,
        newsletter: form.newsletter.checked
    };
    
    // Validate confirm password
    const confirmPassword = form['confirm-password'].value;
    
    let hasError = false;
    
    if (!formData.firstname) {
        showError('firstname', 'First name is required');
        hasError = true;
    }
    
    if (!formData.lastname) {
        showError('lastname', 'Last name is required');
        hasError = true;
    }
    
    if (!validateEmail(formData.email)) {
        showError('email', 'Please enter a valid email address');
        hasError = true;
    }
    
    if (!validatePhone(formData.phone)) {
        showError('phone', 'Please enter a valid phone number');
        hasError = true;
    }
    
    if (!validatePassword(formData.password)) {
        showError('password', 'Password must be at least 8 characters');
        hasError = true;
    }
    
    if (formData.password !== confirmPassword) {
        showError('confirm-password', 'Passwords do not match');
        hasError = true;
    }
    
    if (!form.terms.checked) {
        showToast('Please accept the terms and conditions', 'error');
        hasError = true;
    }
    
    if (hasError) return;
    
    // Show loading
    submitBtn.classList.add('loading');
    
    try {
        const response = await api.register(formData);
        
        if (response.success) {
            this.currentUser = response.data.user;
            localStorage.setItem('currentUser', JSON.stringify(response.data.user));
            
            showToast('Registration successful! Welcome to Tasty!', 'success');
            
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1500);
        }
    } catch (error) {
        submitBtn.classList.remove('loading');
        
        // Handle specific error messages
        if (error.message.includes('already exists')) {
            showError('email', 'This email is already registered');
        }
        
        showToast(error.message || 'Registration failed', 'error');
    }
}
    handleLogout(e) {
        e.preventDefault();
        
        localStorage.removeItem('currentUser');
        this.currentUser = null;
        
        showToast('Logged out successfully', 'success');
        
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1000);
    }

    checkPasswordStrength(password) {
        const strengthBar = document.querySelector('.strength-bar');
        if (!strengthBar) return;
        
        let strength = 0;
        
        // Length
        if (password.length >= 8) strength += 25;
        if (password.length >= 12) strength += 25;
        
        // Complexity
        if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength += 25;
        if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) strength += 25;
        
        strengthBar.style.width = strength + '%';
        
        if (strength <= 25) {
            strengthBar.style.backgroundColor = '#dc3545';
        } else if (strength <= 50) {
            strengthBar.style.backgroundColor = '#ffc107';
        } else if (strength <= 75) {
            strengthBar.style.backgroundColor = '#17a2b8';
        } else {
            strengthBar.style.backgroundColor = '#28a745';
        }
    }

    loadUserData() {
        if (!this.currentUser) return;
        
        // Load personal info
        document.getElementById('firstname').value = this.currentUser.firstname || '';
        document.getElementById('lastname').value = this.currentUser.lastname || '';
        document.getElementById('email').value = this.currentUser.email || '';
        document.getElementById('phone').value = this.currentUser.phone || '';
        document.getElementById('dob').value = this.currentUser.dob || '';
        
        // Update profile header
        document.getElementById('profile-name').textContent = 
            `${this.currentUser.firstname} ${this.currentUser.lastname}`;
        document.getElementById('profile-email').textContent = this.currentUser.email;
        document.getElementById('total-orders').textContent = this.currentUser.orders?.length || 0;
        document.getElementById('loyalty-points').textContent = this.currentUser.loyaltyPoints || 0;
        
        const memberSince = new Date(this.currentUser.createdAt);
        document.getElementById('member-since').textContent = memberSince.getFullYear();
        
        // Load addresses
        this.loadAddresses();
        
        // Load payment methods
        this.loadPaymentMethods();
        
        // Load preferences
        this.loadPreferences();
    }

    updatePersonalInfo(e) {
        e.preventDefault();
        const form = e.target;
        
        // Update user data
        this.currentUser.firstname = form.firstname.value;
        this.currentUser.lastname = form.lastname.value;
        this.currentUser.email = form.email.value;
        this.currentUser.phone = form.phone.value;
        this.currentUser.dob = form.dob.value;
        
        // Update in storage
        this.updateUserInStorage();
        
        // Update profile header
        this.loadUserData();
        
        showToast('Personal information updated successfully', 'success');
    }

    changePassword(e) {
        e.preventDefault();
        const form = e.target;
        
        const currentPassword = form['current-password'].value;
        const newPassword = form['new-password'].value;
        const confirmPassword = form['confirm-password'].value;
        
        // Validate current password
        if (currentPassword !== this.currentUser.password) {
            showToast('Current password is incorrect', 'error');
            return;
        }
        
        // Validate new password
        if (!validatePassword(newPassword)) {
            showToast('New password must be at least 8 characters', 'error');
            return;
        }
        
        if (newPassword !== confirmPassword) {
            showToast('New passwords do not match', 'error');
            return;
        }
        
        // Update password
        this.currentUser.password = newPassword;
        this.updateUserInStorage();
        
        form.reset();
        showToast('Password changed successfully', 'success');
    }

    updatePreferences(e) {
        e.preventDefault();
        const form = e.target;
        
        // Save preferences
        this.currentUser.preferences = {
            dietary: {
                vegetarian: form.vegetarian.checked,
                vegan: form.vegan.checked,
                glutenFree: form['gluten-free'].checked,
                halal: form.halal.checked,
                kosher: form.kosher.checked
            },
            allergies: {
                nuts: form.nuts.checked,
                dairy: form.dairy.checked,
                eggs: form.eggs.checked,
                seafood: form.seafood.checked,
                soy: form.soy.checked
            },
            spiceLevel: form['spice-level'].value,
            notifications: {
                email: form['email-notifications'].checked,
                sms: form['sms-notifications'].checked,
                promotional: form['promotional-offers'].checked
            }
        };
        
        this.updateUserInStorage();
        showToast('Preferences updated successfully', 'success');
    }

    loadPreferences() {
        if (!this.currentUser || !this.currentUser.preferences) return;
        
        const prefs = this.currentUser.preferences;
        const form = document.getElementById('preferences-form');
        if (!form) return;
        
        // Load dietary restrictions
        if (prefs.dietary) {
            Object.keys(prefs.dietary).forEach(key => {
                const checkbox = form[key];
                if (checkbox) checkbox.checked = prefs.dietary[key];
            });
        }
        
        // Load allergies
        if (prefs.allergies) {
            Object.keys(prefs.allergies).forEach(key => {
                const checkbox = form[key];
                if (checkbox) checkbox.checked = prefs.allergies[key];
            });
        }
        
        // Load spice level
        if (prefs.spiceLevel) {
            form['spice-level'].value = prefs.spiceLevel;
        }
        
        // Load notification preferences
        if (prefs.notifications) {
            form['email-notifications'].checked = prefs.notifications.email;
            form['sms-notifications'].checked = prefs.notifications.sms;
            form['promotional-offers'].checked = prefs.notifications.promotional;
        }
    }

    loadAddresses() {
        const addressesList = document.getElementById('addresses-list');
        if (!addressesList) return;
        
        const addresses = this.currentUser.addresses || [];
        
        if (addresses.length === 0) {
            addressesList.innerHTML = '<p class="empty-message">No saved addresses yet</p>';
            return;
        }
        
        addressesList.innerHTML = addresses.map((address, index) => `
            <div class="address-item ${address.isDefault ? 'default' : ''}">
                ${address.isDefault ? '<span class="default-badge">Default</span>' : ''}
                <div class="address-type-tag">${address.type}</div>
                <p>${address.address}</p>
                <p>${address.area}, ${address.city}</p>
                <div class="address-actions">
                    <button class="button button--small" onclick="authManager.editAddress(${index})">Edit</button>
                    ${!address.isDefault ? 
                        `<button class="button button--small button--outline" onclick="authManager.setDefaultAddress(${index})">Set as Default</button>` : 
                        ''
                    }
                    <button class="button button--small button--danger" onclick="authManager.deleteAddress(${index})">Delete</button>
                </div>
            </div>
        `).join('');
    }

    loadPaymentMethods() {
        const paymentList = document.getElementById('payment-methods-list');
        if (!paymentList) return;
        
        const paymentMethods = this.currentUser.paymentMethods || [];
        
        if (paymentMethods.length === 0) {
            paymentList.innerHTML = '<p class="empty-message">No saved payment methods yet</p>';
            return;
        }
        
        paymentList.innerHTML = paymentMethods.map((method, index) => `
            <div class="payment-method-item ${method.isDefault ? 'default' : ''}">
                ${method.isDefault ? '<span class="default-badge">Default</span>' : ''}
                <div class="payment-method-details">
                    <i class='bx bx-credit-card'></i>
                    <div>
                        <p>•••• •••• •••• ${method.last4}</p>
                        <p class="text-small">${method.cardholder}</p>
                    </div>
                </div>
                <div class="payment-actions">
                    ${!method.isDefault ? 
                        `<button class="button button--small button--outline" onclick="authManager.setDefaultPayment(${index})">Set as Default</button>` : 
                        ''
                    }
                    <button class="button button--small button--danger" onclick="authManager.deletePayment(${index})">Delete</button>
                </div>
            </div>
        `).join('');
    }

    setDefaultAddress(index) {
        if (!this.currentUser.addresses) return;
        
        // Remove default from all addresses
        this.currentUser.addresses.forEach(addr => addr.isDefault = false);
        
        // Set new default
        this.currentUser.addresses[index].isDefault = true;
        
        this.updateUserInStorage();
        this.loadAddresses();
        showToast('Default address updated', 'success');
    }

    deleteAddress(index) {
        if (!confirm('Are you sure you want to delete this address?')) return;
        
        this.currentUser.addresses.splice(index, 1);
        
        // If no addresses left, make the first one default
        if (this.currentUser.addresses.length > 0 && !this.currentUser.addresses.some(a => a.isDefault)) {
            this.currentUser.addresses[0].isDefault = true;
        }
        
        this.updateUserInStorage();
        this.loadAddresses();
        showToast('Address deleted successfully', 'success');
    }

    setDefaultPayment(index) {
        if (!this.currentUser.paymentMethods) return;
        
        // Remove default from all payment methods
        this.currentUser.paymentMethods.forEach(method => method.isDefault = false);
        
        // Set new default
        this.currentUser.paymentMethods[index].isDefault = true;
        
        this.updateUserInStorage();
        this.loadPaymentMethods();
        showToast('Default payment method updated', 'success');
    }

    deletePayment(index) {
        if (!confirm('Are you sure you want to delete this payment method?')) return;
        
        this.currentUser.paymentMethods.splice(index, 1);
        
        // If no payment methods left, make the first one default
        if (this.currentUser.paymentMethods.length > 0 && !this.currentUser.paymentMethods.some(p => p.isDefault)) {
            this.currentUser.paymentMethods[0].isDefault = true;
        }
        
        this.updateUserInStorage();
        this.loadPaymentMethods();
        showToast('Payment method deleted successfully', 'success');
    }

    updateUserInStorage() {
        // Update in users array
        const userIndex = this.users.findIndex(u => u.id === this.currentUser.id);
        if (userIndex !== -1) {
            this.users[userIndex] = this.currentUser;
            localStorage.setItem('users', JSON.stringify(this.users));
        }
        
        // Update current user
        localStorage.setItem('currentUser', JSON.stringify(this.currentUser));
    }

    requireAuth() {
        if (!this.currentUser) {
            localStorage.setItem('redirectUrl', window.location.href);
            window.location.href = 'login.html';
            return false;
        }
        return true;
    }
}

// Initialize AuthManager
const authManager = new AuthManager();

// Check if on protected page
const protectedPages = ['checkout.html', 'profile.html', 'orders.html'];
const currentPage = window.location.pathname.split('/').pop();

if (protectedPages.includes(currentPage)) {
    authManager.requireAuth();
}

// Modal Functions
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if(modal) {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if(modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }
}

// Close modal when clicking outside
document.querySelectorAll('.modal').forEach(modal => {
    modal.addEventListener('click', (e) => {
        if(e.target === modal) {
            closeModal(modal.id);
        }
    });
});

// Close modal buttons
document.querySelectorAll('.modal-close').forEach(btn => {
    btn.addEventListener('click', () => {
        const modalId = btn.dataset.modal;
        closeModal(modalId);
    });
});

// Address Modal Functions
const addAddressBtn = document.getElementById('add-address-btn');
if (addAddressBtn) {
    addAddressBtn.addEventListener('click', () => {
        openModal('address-modal');
    });
}

const addressForm = document.getElementById('address-form');
if (addressForm) {
    addressForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const formData = new FormData(addressForm);
        const address = {
            type: formData.get('type'),
            address: formData.get('address'),
            area: formData.get('area'),
            city: formData.get('city'),
            isDefault: authManager.currentUser.addresses?.length === 0
        };
        
        if (!authManager.currentUser.addresses) {
            authManager.currentUser.addresses = [];
        }
        
        authManager.currentUser.addresses.push(address);
        authManager.updateUserInStorage();
        authManager.loadAddresses();
        
        closeModal('address-modal');
        addressForm.reset();
        showToast('Address added successfully', 'success');
    });
}

// Delete account functionality
const deleteAccountBtn = document.getElementById('delete-account');
if (deleteAccountBtn) {
    deleteAccountBtn.addEventListener('click', () => {
        if (confirm('Are you sure you want to delete your account? This action cannot be undone.')) {
            if (confirm('This will permanently delete all your data. Are you absolutely sure?')) {
                // Remove user from users array
                const users = JSON.parse(localStorage.getItem('users')) || [];
                const updatedUsers = users.filter(u => u.id !== authManager.currentUser.id);
                localStorage.setItem('users', JSON.stringify(updatedUsers));
                
                // Clear current user
                localStorage.removeItem('currentUser');
                
                showToast('Account deleted successfully', 'success');
                
                setTimeout(() => {
                    window.location.href = 'index.html';
                }, 1500);
            }
        }
    });
}

// Enable 2FA functionality
const enable2FABtn = document.getElementById('enable-2fa');
if (enable2FABtn) {
    enable2FABtn.addEventListener('click', () => {
        showToast('Two-factor authentication will be available soon!', 'info');
    });
}

// Remember to check for remembered email on login page
if (currentPage === 'login.html') {
    const rememberedEmail = localStorage.getItem('rememberedEmail');
    if (rememberedEmail) {
        const emailInput = document.getElementById('email');
        if (emailInput) {
            emailInput.value = rememberedEmail;
        }
    }
}