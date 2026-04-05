// Cart Management
class CartManager {
    constructor() {
        this.cart = JSON.parse(localStorage.getItem('cart')) || [];
        this.appliedPromo = null;
        this.promoCodes = {
            'TASTY10': { discount: 0.10, description: '10% off' },
            'WELCOME20': { discount: 0.20, description: '20% off for new users' },
            'FREESHIP': { discount: 5, description: 'Free delivery', type: 'delivery' }
        };
        // Init will be called when DOM is ready
    }

    init() {
        this.loadMenuItems();
        this.updateCartCount();
        this.displayCartItems();
        this.loadRecommendedItems();
        this.setupEventListeners();
    }

    loadMenuItems() {
        // Menu items data
        this.menuItems = [
            {
                id: 1,
                name: "Greek Salad",
                category: "salad",
                price: 12.99,
                image: "assets/img/plate1.png",
                description: "Fresh vegetables with feta cheese",
                calories: 250,
                rating: 4.5,
                reviews: 124
            },
            {
                id: 2,
                name: "Grilled Salmon",
                category: "main",
                price: 24.99,
                image: "assets/img/plate2.png",
                description: "Atlantic salmon with herbs",
                calories: 450,
                rating: 4.8,
                reviews: 89
            },
            {
                id: 3,
                name: "Caesar Salad",
                category: "salad",
                price: 10.99,
                image: "assets/img/plate3.png",
                description: "Classic caesar with croutons",
                calories: 300,
                rating: 4.3,
                reviews: 156
            },
            {
                id: 4,
                name: "Beef Steak",
                category: "main",
                price: 28.99,
                image: "assets/img/plate1.png",
                description: "Premium beef with sides",
                calories: 650,
                rating: 4.9,
                reviews: 203
            },
            {
                id: 5,
                name: "Chocolate Cake",
                category: "dessert",
                price: 8.99,
                image: "assets/img/plate2.png",
                description: "Rich chocolate dessert",
                calories: 420,
                rating: 4.7,
                reviews: 178
            },
            {
                id: 6,
                name: "Fresh Juice",
                category: "beverage",
                price: 5.99,
                image: "assets/img/plate3.png",
                description: "Freshly squeezed orange juice",
                calories: 120,
                rating: 4.4,
                reviews: 92
            },
            {
                id: 7,
                name: "Pasta Carbonara",
                category: "main",
                price: 18.99,
                image: "assets/img/plate1.png",
                description: "Creamy pasta with bacon",
                calories: 550,
                rating: 4.6,
                reviews: 145
            },
            {
                id: 8,
                name: "Tiramisu",
                category: "dessert",
                price: 7.99,
                image: "assets/img/plate2.png",
                description: "Italian coffee dessert",
                calories: 380,
                rating: 4.8,
                reviews: 167
            }
        ];

        this.displayMenu();
    }

    displayMenu(category = 'all') {
        const menuContainer = document.getElementById('menu-container');
        if (!menuContainer) {
            console.error('Menu container not found!');
            return;
        }

        const filteredItems = category === 'all' 
            ? this.menuItems 
            : this.menuItems.filter(item => item.category === category);

        menuContainer.innerHTML = filteredItems.map(item => `
            <div class="menu__content" data-category="${item.category}">
                <img src="${item.image}" alt="${item.name}" class="menu__img">
                <h3 class="menu__name">${item.name}</h3>
                <span class="menu__detail">${item.description}</span>
                <div class="menu__info">
                    <span class="menu__calories">${item.calories} cal</span>
                    <span class="menu__rating">
                        <i class='bx bxs-star'></i> ${item.rating} (${item.reviews})
                    </span>
                </div>
                <span class="menu__preci">$${item.price.toFixed(2)}</span>
                <button class="button menu__button" onclick="window.cartManager.addToCart(${item.id})">
                    <i class='bx bx-cart-alt'></i>
                </button>
            </div>
        `).join('');
    }

    setupEventListeners() {
        // Category filter
        document.querySelectorAll('.category-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.displayMenu(btn.dataset.category);
            });
        });

        // Menu search
        const menuSearch = document.getElementById('menu-search');
        if (menuSearch) {
            menuSearch.addEventListener('input', (e) => {
                const searchTerm = e.target.value.toLowerCase();
                const filteredItems = this.menuItems.filter(item => 
                    item.name.toLowerCase().includes(searchTerm) ||
                    item.description.toLowerCase().includes(searchTerm)
                );
                
                const menuContainer = document.getElementById('menu-container');
                if (!menuContainer) return;
                
                if (filteredItems.length === 0) {
                    menuContainer.innerHTML = '<p class="empty-message">No items found</p>';
                } else {
                    menuContainer.innerHTML = filteredItems.map(item => `
                        <div class="menu__content" data-category="${item.category}">
                            <img src="${item.image}" alt="${item.name}" class="menu__img">
                            <h3 class="menu__name">${item.name}</h3>
                            <span class="menu__detail">${item.description}</span>
                            <div class="menu__info">
                                <span class="menu__calories">${item.calories} cal</span>
                                <span class="menu__rating">
                                    <i class='bx bxs-star'></i> ${item.rating} (${item.reviews})
                                </span>
                            </div>
                            <span class="menu__preci">$${item.price.toFixed(2)}</span>
                            <button class="button menu__button" onclick="window.cartManager.addToCart(${item.id})">
                                <i class='bx bx-cart-alt'></i>
                            </button>
                        </div>
                    `).join('');
                }
            });
        }

        // Promo code
        const applyPromoBtn = document.getElementById('apply-promo');
        if (applyPromoBtn) {
            applyPromoBtn.addEventListener('click', () => this.applyPromoCode());
        }

        // Checkout button
        const checkoutBtn = document.getElementById('checkout-btn');
        if (checkoutBtn) {
            checkoutBtn.addEventListener('click', () => {
                if (this.cart.length === 0) {
                    showToast('Your cart is empty', 'error');
                    return;
                }
                
                if (typeof authManager !== 'undefined' && !authManager.requireAuth()) return;
                
                // Save cart state with promo
                localStorage.setItem('checkoutCart', JSON.stringify({
                    items: this.cart,
                    promo: this.appliedPromo
                }));
                
                window.location.href = 'checkout.html';
            });
        }

        // Order type change
        const orderTypeInputs = document.querySelectorAll('input[name="orderType"]');
        orderTypeInputs.forEach(input => {
            input.addEventListener('change', (e) => {
                const deliverySection = document.getElementById('delivery-section');
                const pickupSection = document.getElementById('pickup-section');
                
                if (e.target.value === 'delivery') {
                    if (deliverySection) deliverySection.style.display = 'block';
                    if (pickupSection) pickupSection.style.display = 'none';
                    
                    // Clear pickup fields
                    if (pickupSection) {
                        const pickupInputs = pickupSection.querySelectorAll('input, select, textarea');
                        pickupInputs.forEach(input => {
                            input.value = '';
                        });
                    }
                } else {
                    if (deliverySection) deliverySection.style.display = 'none';
                    if (pickupSection) pickupSection.style.display = 'block';
                    
                    // Clear delivery fields that are not saved addresses
                    const newAddressForm = document.getElementById('new-address-form');
                    if (newAddressForm && newAddressForm.style.display === 'block') {
                        const deliveryInputs = newAddressForm.querySelectorAll('input, select, textarea');
                        deliveryInputs.forEach(input => {
                            if (input.type !== 'checkbox') {
                                input.value = '';
                            }
                        });
                    }
                }
                
                this.updateCheckoutSummary();
            });
        });

        // Add new address toggle
        const addNewAddressBtn = document.getElementById('add-new-address');
        if (addNewAddressBtn) {
            addNewAddressBtn.addEventListener('click', () => {
                const form = document.getElementById('new-address-form');
                if (form) {
                    form.style.display = form.style.display === 'none' ? 'block' : 'none';
                }
            });
        }

        // Add new card toggle
        const addNewCardBtn = document.getElementById('add-new-card');
        if (addNewCardBtn) {
            addNewCardBtn.addEventListener('click', () => {
                const form = document.getElementById('new-card-form');
                if (form) {
                    form.style.display = form.style.display === 'none' ? 'block' : 'none';
                }
            });
        }

        // Payment method change
        const paymentInputs = document.querySelectorAll('input[name="payment"]');
        paymentInputs.forEach(input => {
            input.addEventListener('change', (e) => {
                const cardDetails = document.getElementById('card-details');
                if (cardDetails) {
                    cardDetails.style.display = e.target.value === 'card' ? 'block' : 'none';
                }
            });
        });

        // Checkout form
        const checkoutForm = document.getElementById('checkout-form');
        if (checkoutForm) {
            this.loadCheckoutData();
            checkoutForm.addEventListener('submit', (e) => this.handleCheckout(e));
        }

        // Credit card formatting
        const cardNumberInput = document.querySelector('input[name="cardnumber"]');
        if (cardNumberInput) {
            cardNumberInput.addEventListener('input', (e) => {
                let value = e.target.value.replace(/\s/g, '');
                let formattedValue = value.match(/.{1,4}/g)?.join(' ') || value;
                e.target.value = formattedValue;
            });
        }

        const expiryInput = document.querySelector('input[name="expiry"]');
        if (expiryInput) {
            expiryInput.addEventListener('input', (e) => {
                let value = e.target.value.replace(/\D/g, '');
                if (value.length >= 2) {
                    value = value.slice(0, 2) + '/' + value.slice(2, 4);
                }
                e.target.value = value;
            });
        }

        const cvvInput = document.querySelector('input[name="cvv"]');
        if (cvvInput) {
            cvvInput.addEventListener('input', (e) => {
                e.target.value = e.target.value.replace(/\D/g, '');
            });
        }
    }

    addToCart(itemId) {
        const item = this.menuItems.find(i => i.id === itemId);
        if (!item) return;

        const existingItem = this.cart.find(i => i.id === itemId);
        
        if (existingItem) {
            existingItem.quantity += 1;
        } else {
            this.cart.push({
                ...item,
                quantity: 1
            });
        }

        this.saveCart();
        this.updateCartCount();
        showToast(`${item.name} added to cart!`, 'success');
        
        // Animate cart icon
        const cartIcon = document.querySelector('.nav__cart');
        if (cartIcon) {
            cartIcon.classList.add('bounce');
            setTimeout(() => cartIcon.classList.remove('bounce'), 600);
        }
    }

    removeFromCart(itemId) {
        this.cart = this.cart.filter(item => item.id !== itemId);
        this.saveCart();
        this.updateCartCount();
        this.displayCartItems();
        showToast('Item removed from cart', 'info');
    }

    updateQuantity(itemId, change) {
        const item = this.cart.find(i => i.id === itemId);
        if (!item) return;

        item.quantity += change;
        
        if (item.quantity <= 0) {
            this.removeFromCart(itemId);
        } else {
            this.saveCart();
            this.displayCartItems();
        }
    }

    saveCart() {
        localStorage.setItem('cart', JSON.stringify(this.cart));
    }

    updateCartCount() {
        const cartCounts = document.querySelectorAll('#cart-count');
        const totalItems = this.cart.reduce((sum, item) => sum + item.quantity, 0);
        cartCounts.forEach(count => count.textContent = totalItems);
    }

    displayCartItems() {
        const cartItemsContainer = document.getElementById('cart-items');
        if (!cartItemsContainer) return;

        if (this.cart.length === 0) {
            cartItemsContainer.innerHTML = `
                <div class="empty-cart">
                    <i class='bx bx-cart'></i>
                    <h3>Your cart is empty</h3>
                    <p>Add some delicious items from our menu!</p>
                    <a href="index.html#menu" class="button">Browse Menu</a>
                </div>
            `;
            this.updateCartSummary();
            return;
        }

        cartItemsContainer.innerHTML = this.cart.map(item => `
            <div class="cart-item">
                <img src="${item.image}" alt="${item.name}">
                <div class="cart-item-details">
                    <h4 class="cart-item-name">${item.name}</h4>
                    <p class="cart-item-description">${item.description}</p>
                    <p class="cart-item-price">$${item.price.toFixed(2)}</p>
                    <div class="cart-item-quantity">
                        <button class="quantity-btn" onclick="window.cartManager.updateQuantity(${item.id}, -1)">
                            <i class='bx bx-minus'></i>
                        </button>
                        <span>${item.quantity}</span>
                        <button class="quantity-btn" onclick="window.cartManager.updateQuantity(${item.id}, 1)">
                            <i class='bx bx-plus'></i>
                        </button>
                    </div>
                </div>
                <div class="cart-item-total">
                    <p>$${(item.price * item.quantity).toFixed(2)}</p>
                </div>
                <i class='bx bx-trash cart-item-remove' onclick="window.cartManager.removeFromCart(${item.id})"></i>
            </div>
        `).join('');

        this.updateCartSummary();
    }

    updateCartSummary() {
        const subtotal = this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const orderType = document.querySelector('input[name="orderType"]:checked')?.value || 'delivery';
        const deliveryFee = orderType === 'delivery' && this.cart.length > 0 ? 5 : 0;
        
        let discount = 0;
        if (this.appliedPromo) {
            if (this.appliedPromo.type === 'delivery' && orderType === 'delivery') {
                discount = deliveryFee;
            } else if (!this.appliedPromo.type) {
                discount = subtotal * this.appliedPromo.discount;
            }
        }
        
        const tax = (subtotal - discount) * 0.08;
        const total = subtotal + deliveryFee - discount + tax;

        const elements = {
            'subtotal': `$${subtotal.toFixed(2)}`,
            'delivery-fee': `$${deliveryFee.toFixed(2)}`,
            'discount': `-$${discount.toFixed(2)}`,
            'tax': `$${tax.toFixed(2)}`,
            'total': `$${total.toFixed(2)}`
        };

        Object.entries(elements).forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element) element.textContent = value;
        });

        const discountRow = document.getElementById('discount-row');
        if (discountRow) {
            discountRow.style.display = discount > 0 ? 'flex' : 'none';
        }
    }

    applyPromoCode() {
        const promoInput = document.getElementById('promo-code');
        const promoMessage = document.getElementById('promo-message');
        
        if (!promoInput || !promoMessage) return;
        
        const code = promoInput.value.trim().toUpperCase();
        
        if (!code) {
            promoMessage.textContent = 'Please enter a promo code';
            promoMessage.className = 'promo-message error';
            return;
        }
        
        const promo = this.promoCodes[code];
        
        if (promo) {
            this.appliedPromo = promo;
            promoMessage.textContent = `Promo applied: ${promo.description}`;
            promoMessage.className = 'promo-message success';
            this.updateCartSummary();
            showToast('Promo code applied successfully!', 'success');
        } else {
            promoMessage.textContent = 'Invalid promo code';
            promoMessage.className = 'promo-message error';
            showToast('Invalid promo code', 'error');
        }
    }

    loadRecommendedItems() {
        const recommendedContainer = document.getElementById('recommended-items');
        if (!recommendedContainer) return;
        
        const notInCart = this.menuItems.filter(item => 
            !this.cart.find(cartItem => cartItem.id === item.id)
        );
        
        const recommended = notInCart.sort(() => Math.random() - 0.5).slice(0, 3);
        
        recommendedContainer.innerHTML = recommended.map(item => `
            <div class="recommended-item" onclick="window.cartManager.addToCart(${item.id})">
                <img src="${item.image}" alt="${item.name}">
                <div class="recommended-item-details">
                    <p class="recommended-item-name">${item.name}</p>
                    <p class="recommended-item-price">$${item.price.toFixed(2)}</p>
                </div>
                <button class="button button--small">
                    <i class='bx bx-plus'></i>
                </button>
            </div>
        `).join('');
    }

    loadCheckoutData() {
        const checkoutData = JSON.parse(localStorage.getItem('checkoutCart'));
        if (!checkoutData) {
            window.location.href = 'cart.html';
            return;
        }
        
        this.cart = checkoutData.items;
        this.appliedPromo = checkoutData.promo;
        
        const orderItemsContainer = document.getElementById('order-items');
        if (orderItemsContainer) {
            orderItemsContainer.innerHTML = this.cart.map(item => `
                <div class="order-item">
                    <div>
                        <p class="order-item-name">${item.name}</p>
                        <p class="order-item-qty">Qty: ${item.quantity}</p>
                    </div>
                    <span>$${(item.price * item.quantity).toFixed(2)}</span>
                </div>
            `).join('');
        }
        
        if (typeof authManager !== 'undefined' && authManager.currentUser?.addresses) {
            const savedAddresses = document.getElementById('saved-addresses');
            if (savedAddresses) {
                savedAddresses.innerHTML = authManager.currentUser.addresses.map((address, index) => `
                    <div class="address-card ${address.isDefault ? 'selected' : ''}" 
                         onclick="selectAddress(this, ${index})">
                        <input type="radio" name="selectedAddress" value="${index}" ${address.isDefault ? 'checked' : ''} style="display: none;">
                        <div class="address-type-tag">${address.type}</div>
                        <p>${address.address}</p>
                        <p>${address.area}, ${address.city}</p>
                    </div>
                `).join('');
            }
        }
        
        if (typeof authManager !== 'undefined' && authManager.currentUser?.paymentMethods) {
            const savedCards = document.getElementById('saved-cards');
            if (savedCards) {
                savedCards.innerHTML = authManager.currentUser.paymentMethods.map((method, index) => `
                    <div class="address-card ${method.isDefault ? 'selected' : ''}"
                         onclick="selectCard(this, ${index})">
                        <input type="radio" name="selectedCard" value="${index}" ${method.isDefault ? 'checked' : ''} style="display: none;">
                        <i class='bx bx-credit-card'></i>
                        <p>•••• •••• •••• ${method.last4}</p>
                        <p>${method.cardholder}</p>
                    </div>
                `).join('');
            }
        }
        
        this.updateCheckoutSummary();
    }

    updateCheckoutSummary() {
        this.updateCartSummary();
    }

    async handleCheckout(e) {
        e.preventDefault();
        
        const form = e.target;
        const submitBtn = document.getElementById('place-order-btn');
        
        form.querySelectorAll('.error').forEach(el => el.classList.remove('error'));
        
        const orderType = form.orderType.value;
        const paymentMethod = form.payment.value;
        
        // Validation
        if (orderType === 'delivery') {
            const selectedAddress = form.querySelector('input[name="selectedAddress"]:checked');
            
            if (!selectedAddress) {
                const newAddressForm = document.getElementById('new-address-form');
                
                if (!newAddressForm || newAddressForm.style.display === 'none') {
                    showToast('Please select a delivery address or add a new one', 'error');
                    return;
                }
                
                const requiredFields = {
                    'fullname': 'Full name',
                    'phone': 'Phone number',
                    'address': 'Street address',
                    'city': 'City',
                    'area': 'Area'
                };
                
                for (const [fieldName, fieldLabel] of Object.entries(requiredFields)) {
                    const field = form[fieldName];
                    if (field && !field.value.trim()) {
                        showToast(`Please enter ${fieldLabel}`, 'error');
                        field.focus();
                        field.classList.add('error');
                        return;
                    }
                }
            }
        } else {
            const pickupPhone = form.pickupPhone;
            if (!pickupPhone.value.trim()) {
                showToast('Please provide a contact number for pickup', 'error');
                pickupPhone.focus();
                pickupPhone.classList.add('error');
                return;
            }
            
            if (typeof validatePhone !== 'undefined' && !validatePhone(pickupPhone.value)) {
                showToast('Please enter a valid phone number', 'error');
                pickupPhone.focus();
                pickupPhone.classList.add('error');
                return;
            }
        }
        
        if (paymentMethod === 'card') {
            const selectedCard = form.querySelector('input[name="selectedCard"]:checked');
            const newCardForm = document.getElementById('new-card-form');
            
            if (!selectedCard && (!newCardForm || newCardForm.style.display === 'none')) {
                showToast('Please select a payment card or add a new one', 'error');
                return;
            }
            
            if (!selectedCard && newCardForm && newCardForm.style.display === 'block') {
                const cardFields = {
                    'cardnumber': 'Card number',
                    'cardholder': 'Cardholder name',
                    'expiry': 'Expiry date',
                    'cvv': 'CVV'
                };
                
                for (const [fieldName, fieldLabel] of Object.entries(cardFields)) {
                    const field = form[fieldName];
                    if (field && !field.value.trim()) {
                        showToast(`Please enter ${fieldLabel}`, 'error');
                        field.focus();
                        field.classList.add('error');
                        return;
                    }
                }
                
                const cardNumber = form.cardnumber.value.replace(/\s/g, '');
                if (cardNumber.length < 13 || cardNumber.length > 19) {
                    showToast('Please enter a valid card number', 'error');
                    form.cardnumber.focus();
                    form.cardnumber.classList.add('error');
                    return;
                }
                
                const expiry = form.expiry.value;
                if (!/^\d{2}\/\d{2}$/.test(expiry)) {
                    showToast('Please enter expiry in MM/YY format', 'error');
                    form.expiry.focus();
                    form.expiry.classList.add('error');
                    return;
                }
                
                const cvv = form.cvv.value;
                if (!/^\d{3,4}$/.test(cvv)) {
                    showToast('Please enter a valid CVV', 'error');
                    form.cvv.focus();
                    form.cvv.classList.add('error');
                    return;
                }
            }
        }
        
        submitBtn.classList.add('loading');
        
        // Create order
        const order = {
            userId: (typeof authManager !== 'undefined' && authManager.currentUser) ? authManager.currentUser.id : null,
            items: this.cart,
            subtotal: this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0),
            deliveryFee: orderType === 'delivery' ? 5 : 0,
            discount: this.appliedPromo ? this.calculateDiscount() : 0,
            tax: 0,
            total: 0,
            orderType: orderType,
            paymentMethod: paymentMethod,
            status: 'confirmed',
            specialInstructions: form.specialInstructions?.value || ''
        };
        
        order.tax = (order.subtotal + order.deliveryFee - order.discount) * 0.08;
        order.total = order.subtotal + order.deliveryFee - order.discount + order.tax;
        
        if (orderType === 'delivery') {
            const selectedAddress = form.querySelector('input[name="selectedAddress"]:checked');
            if (selectedAddress && typeof authManager !== 'undefined' && authManager.currentUser) {
                order.deliveryAddress = authManager.currentUser.addresses[selectedAddress.value];
            } else {
                order.deliveryAddress = {
                    fullname: form.fullname.value,
                    phone: form.phone.value,
                    addressType: form.addressType.value,
                    address: form.address.value,
                    city: form.city.value,
                    area: form.area.value,
                    instructions: form.instructions.value
                };
            }
        } else {
            order.pickupInfo = {
                time: form.pickupTime.value,
                phone: form.pickupPhone.value
            };
        }
        
        try {
            // API call to create order (if api exists)
            if (typeof api !== 'undefined' && api.createOrder) {
                const response = await api.createOrder(order);
                
                if (response.success) {
                    // Clear cart
                    this.cart = [];
                    this.saveCart();
                    localStorage.removeItem('checkoutCart');
                    
                    // Redirect to success page
                    localStorage.setItem('lastOrder', JSON.stringify(response.data));
                    window.location.href = 'order-success.html';
                } else {
                    throw new Error(response.error || 'Failed to create order');
                }
            } else {
                // Fallback for demo - simulate success
                this.cart = [];
                this.saveCart();
                localStorage.removeItem('checkoutCart');
                
                // Create mock order for demo
                order.id = 'ORD' + Date.now();
                order.createdAt = new Date().toISOString();
                localStorage.setItem('lastOrder', JSON.stringify(order));
                window.location.href = 'order-success.html';
            }
        } catch (error) {
            submitBtn.classList.remove('loading');
            showToast(error.message || 'Failed to place order. Please try again.', 'error');
        }
    }

    calculateDiscount() {
        if (!this.appliedPromo) return 0;
        
        const subtotal = this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        
        if (this.appliedPromo.type === 'delivery') {
            return 5;
        } else {
            return subtotal * this.appliedPromo.discount;
        }
    }

    reorderItems(orderId) {
        const order = (typeof authManager !== 'undefined' && authManager.currentUser) 
            ? authManager.currentUser.orders.find(o => o.id === orderId) 
            : null;
            
        if (!order) return;
        
        order.items.forEach(item => {
            const menuItem = this.menuItems.find(m => m.id === item.id);
            if (menuItem) {
                const existingItem = this.cart.find(i => i.id === item.id);
                if (existingItem) {
                    existingItem.quantity += item.quantity;
                } else {
                    this.cart.push({
                        ...menuItem,
                        quantity: item.quantity
                    });
                }
            }
        });
        
        this.saveCart();
        showToast('Items added to cart!', 'success');
        
        setTimeout(() => {
            window.location.href = 'cart.html';
        }, 1000);
    }
}

// Helper functions
function selectAddress(element, index) {
    document.querySelectorAll('#saved-addresses .address-card').forEach(card => {
        card.classList.remove('selected');
    });
    element.classList.add('selected');
    element.querySelector('input[type="radio"]').checked = true;
}

function selectCard(element, index) {
    document.querySelectorAll('#saved-cards .address-card').forEach(card => {
        card.classList.remove('selected');
    });
    element.classList.add('selected');
    element.querySelector('input[type="radio"]').checked = true;
}

// Toast notification function (if not defined elsewhere)
function showToast(message, type = 'info') {
    const toastContainer = document.getElementById('toast-container');
    if (!toastContainer) {
        console.error('Toast container not found');
        return;
    }
    
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <i class='bx ${type === 'success' ? 'bx-check-circle' : type === 'error' ? 'bx-x-circle' : 'bx-info-circle'}'></i>
        <span>${message}</span>
    `;
    
    toastContainer.appendChild(toast);
    
    setTimeout(() => {
        toast.classList.add('show');
    }, 10);
    
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Initialize CartManager when DOM is ready
let cartManager;

document.addEventListener('DOMContentLoaded', () => {
    cartManager = new CartManager();
    window.cartManager = cartManager;
    cartManager.init();
});

// Order management
if (window.location.pathname.includes('orders.html')) {
    document.addEventListener('DOMContentLoaded', () => {
        loadOrders();
    });
}

async function loadOrders() {
    const ordersList = document.getElementById('orders-list');
    if (!ordersList) return;
    
    try {
        if (typeof api !== 'undefined' && api.getOrders && typeof authManager !== 'undefined' && authManager.currentUser) {
            const response = await api.getOrders(authManager.currentUser.id);
            
            if (response.success && response.data.length > 0) {
                const orders = response.data.sort((a, b) => 
                    new Date(b.createdAt) - new Date(a.createdAt)
                );
                
                ordersList.innerHTML = orders.map(order => {
                    const orderDate = new Date(order.createdAt);
                    const statusClass = order.status.toLowerCase().replace(/\s+/g, '-');
                    
                    return `
                        <div class="order-card" data-status="${statusClass}" onclick="showOrderDetails('${order.id}')">
                            <div class="order-header">
                                <div>
                                    <p class="order-number">Order #${order.id}</p>
                                    <p class="order-date">${orderDate.toLocaleDateString()} at ${orderDate.toLocaleTimeString()}</p>
                                </div>
                                <span class="order-status ${statusClass}">${order.status}</span>
                            </div>
                            
                            <div class="order-items-preview">
                                ${order.items.slice(0, 3).map(item => `
                                    <div class="order-item-preview">
                                        <img src="${item.image}" alt="${item.name}">
                                        <span>${item.name} x${item.quantity}</span>
                                    </div>
                                `).join('')}
                                ${order.items.length > 3 ? `<p>+${order.items.length - 3} more items</p>` : ''}
                            </div>
                            
                            <div class="order-footer">
                                <span class="order-total">Total: $${order.total.toFixed(2)}</span>
                                <span class="order-action">View Details <i class='bx bx-chevron-right'></i></span>
                            </div>
                        </div>
                    `;
                }).join('');
            } else {
                ordersList.innerHTML = `
                    <div class="empty-orders">
                        <i class='bx bx-receipt'></i>
                        <h3>No orders yet</h3>
                        <p>Start ordering delicious food!</p>
                        <a href="index.html#menu" class="button">Browse Menu</a>
                    </div>
                `;
            }
        } else {
            // Fallback for demo
            ordersList.innerHTML = `
                <div class="empty-orders">
                    <i class='bx bx-receipt'></i>
                    <h3>No orders yet</h3>
                    <p>Start ordering delicious food!</p>
                    <a href="index.html#menu" class="button">Browse Menu</a>
                </div>
            `;
        }
    } catch (error) {
        showToast('Failed to load orders', 'error');
    }
}

async function showOrderDetails(orderId) {
    try {
        if (typeof api !== 'undefined' && api.getOrderDetails) {
            const response = await api.getOrderDetails(orderId);
            
            if (response.success) {
                const order = response.data;
                const modal = document.getElementById('order-details-modal');
                const content = document.getElementById('order-details-content');
                
                const orderDate = new Date(order.createdAt);
                const deliveryDate = new Date(order.estimatedDelivery);
                
                content.innerHTML = `
                    <div class="order-details">
                        <div class="order-details-header">
                            <h4>Order #${order.id}</h4>
                            <span class="order-status ${order.status.toLowerCase().replace(/\s+/g, '-')}">${order.status}</span>
                        </div>
                        
                        <div class="order-details-info">
                            <p><strong>Order Date:</strong> ${orderDate.toLocaleDateString()} at ${orderDate.toLocaleTimeString()}</p>
                            <p><strong>Order Type:</strong> ${order.orderType === 'delivery' ? 'Delivery' : 'Pickup'}</p>
                            <p><strong>Payment Method:</strong> ${order.paymentMethod}</p>
                            ${order.orderType === 'delivery' ? 
                                `<p><strong>Delivery Address:</strong> ${order.deliveryAddress.address}, ${order.deliveryAddress.area}, ${order.deliveryAddress.city}</p>` : 
                                `<p><strong>Pickup Time:</strong> ${order.pickupInfo.time}</p>`
                            }
                        </div>
                        
                        <div class="order-details-items">
                            <h5>Order Items</h5>
                            ${order.items.map(item => `
                                <div class="order-detail-item">
                                    <img src="${item.image}" alt="${item.name}">
                                    <div>
                                        <p>${item.name}</p>
                                        <p>$${item.price.toFixed(2)} x ${item.quantity}</p>
                                    </div>
                                    <span>$${(item.price * item.quantity).toFixed(2)}</span>
                                </div>
                            `).join('')}
                        </div>
                        
                        <div class="order-details-summary">
                            <div class="summary-item">
                                <span>Subtotal</span>
                                <span>$${order.subtotal.toFixed(2)}</span>
                            </div>
                            ${order.deliveryFee > 0 ? `
                                <div class="summary-item">
                                    <span>Delivery Fee</span>
                                    <span>$${order.deliveryFee.toFixed(2)}</span>
                                </div>
                            ` : ''}
                            ${order.discount > 0 ? `
                                <div class="summary-item">
                                    <span>Discount</span>
                                    <span class="discount-amount">-$${order.discount.toFixed(2)}</span>
                                </div>
                            ` : ''}
                            <div class="summary-item">
                                <span>Tax</span>
                                <span>$${order.tax.toFixed(2)}</span>
                            </div>
                            <div class="summary-total">
                                <span>Total</span>
                                <span>$${order.total.toFixed(2)}</span>
                            </div>
                        </div>
                        
                        <div class="order-details-actions">
                            ${order.status === 'delivered' ? 
                                `<button class="button" onclick="window.cartManager.reorderItems('${order.id}')">Reorder</button>` : 
                                order.status === 'confirmed' || order.status === 'preparing' ? 
                                `<button class="button button--danger" onclick="cancelOrder('${order.id}')">Cancel Order</button>` : ''
                            }
                        </div>
                    </div>
                `;
                
                openModal('order-details-modal');
            }
        }
    } catch (error) {
        showToast('Failed to load order details', 'error');
    }
}

async function cancelOrder(orderId) {
    if (!confirm('Are you sure you want to cancel this order?')) return;
    
    try {
        if (typeof api !== 'undefined' && api.cancelOrder) {
            const response = await api.cancelOrder(orderId);
            
            if (response.success) {
                showToast('Order cancelled successfully', 'success');
                closeModal('order-details-modal');
                loadOrders();
            } else {
                throw new Error(response.error);
            }
        }
    } catch (error) {
        showToast(error.message || 'Failed to cancel order', 'error');
    }
}

// Modal functions (if not defined elsewhere)
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'flex';
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
    }
}

// Order filters
document.addEventListener('DOMContentLoaded', () => {
    const filterBtns = document.querySelectorAll('.filter-btn');
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const filter = btn.dataset.filter;
            
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            const orderCards = document.querySelectorAll('.order-card');
            orderCards.forEach(card => {
                if (filter === 'all' || card.dataset.status === filter) {
                    card.style.display = 'block';
                } else {
                    card.style.display = 'none';
                }
            });
        });
    });
});

// Order success page
if (window.location.pathname.includes('order-success.html')) {
    document.addEventListener('DOMContentLoaded', () => {
        const lastOrder = JSON.parse(localStorage.getItem('lastOrder'));
        if (lastOrder) {
            const orderNumberEl = document.getElementById('order-number');
            const deliveryTimeEl = document.getElementById('delivery-time');
            
            if (orderNumberEl) orderNumberEl.textContent = lastOrder.id;
            if (deliveryTimeEl) deliveryTimeEl.textContent = 
                lastOrder.orderType === 'delivery' ? '30-45 minutes' : '15-20 minutes';
                
            // Simulate order tracking
            setTimeout(() => {
                const preparingEl = document.getElementById('preparing');
                if (preparingEl) preparingEl.classList.add('active');
            }, 5000);
            
            setTimeout(() => {
                const onWayEl = document.getElementById('on-way');
                if (onWayEl) onWayEl.classList.add('active');
            }, 15000);
        }
    });
}