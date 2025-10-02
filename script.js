let productsData = null;
async function loadProductData() {
    try {
        const response = await fetch('./quantumComputerData.json');
        if (!response.ok) {
            throw new Error('Failed to load product data');
        }
        productsData = await response.json();
        console.log('Product data loaded successfully');
        updateFeaturedProducts() 
    } catch (error) {
        console.error('Error loading product data:', error);
        // Fallback to empty products array
        productsData = { products: [] };
    }
}

function updateFeaturedProducts() {
    const featuredProductsContainer = document.getElementById('products-list');
    if ( !productsData || !productsData.products) return;
    
    // Clear existing products
    featuredProductsContainer.innerHTML = '';
    
    // Take first 4 products for featured section
    const featuredProducts = productsData.products.slice(0, 4);
    
    featuredProducts.forEach(product => {
        const hasDiscount = product.discountPrice < product.price;
        const discountPercent = hasDiscount ? Math.round(((product.price - product.discountPrice) / product.price) * 100) : 0;
        
        const productCardHtml = `
            <div class="col-md-3">
                <div class="product-card" onclick="navigateToProduct(${product.id})" style="cursor: pointer;">
                    <div class="product-image">
                        <img src="${product.image}" alt="${product.name}" class="icon-img">
                    </div>
                    <h5 class="text-light">${product.name}</h5>
                    <p class="text-muted">${product.category}</p>
                    <div class="d-flex justify-content-between align-items-center">
                        ${hasDiscount ? 
                            `<div>
                                <span class="product-price">$${product.discountPrice.toFixed(2)}</span>
                                <small class="text-muted text-decoration-line-through ms-2">$${product.price.toFixed(2)}</small>
                                <span class="badge bg-danger ms-2">-${discountPercent}%</span>
                            </div>` : 
                            `<span class="product-price">$${product.price.toFixed(2)}</span>`
                        }
                    </div>
                    <button class="btn btn-sm btn-quantum mt-3 w-100" onclick="event.stopPropagation(); addToCartFromHome(${product.id})">
                        <i class="fas fa-cart-plus me-2"></i>Add to Cart
                    </button>
                </div>
            </div>
        `;
        
        featuredProductsContainer.insertAdjacentHTML('beforeend', productCardHtml);
    });
}

// Navigate to product details page
function navigateToProduct(productId) {
    window.location.href = `productDetails.html?id=${productId}`;
}

//Clear cart on page load
window.addEventListener("load", function () {
    // Remove cart from localStorage
    localStorage.removeItem('cart');
    
    // Reset cart count badge to 0
    const cartBadge = document.querySelector('.badge.bg-success');
    if (cartBadge) {
      cartBadge.textContent = 0;
    }
  });

// Toast notification
function showToast(message, type = 'info') {
    const existingToast = document.querySelector('.toast');
    if (existingToast) {
        existingToast.remove();
    }

    const toastHtml = `
        <div class="toast position-fixed top-0 end-0 m-3" role="alert" aria-live="assertive" aria-atomic="true" style="z-index: 9999;">
            <div class="toast-header bg-${type === 'success' ? 'success' : 'primary'} text-white">
                <i class="fas fa-${type === 'success' ? 'check-circle' : 'info-circle'} me-2"></i>
                <strong class="me-auto">Quantum Computer</strong>
                <button type="button" class="btn-close btn-close-white" data-bs-dismiss="toast" aria-label="Close"></button>
            </div>
            <div class="toast-body bg-dark text-light">
                ${message}
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', toastHtml);
    const toast = new bootstrap.Toast(document.querySelector('.toast'));
    toast.show();
}

// Add to cart from home page
function addToCartFromHome(productId) {
    const product = productsData.products.find(p => p.id === productId);
    if (!product) return;
    
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    const existingItemIndex = cart.findIndex(item => item.id === productId);
    
    if (existingItemIndex >= 0) {
        cart[existingItemIndex].quantity += 1;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: product.discountPrice,
            image: product.image,
            quantity: 1
        });
    }
    
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCount();
    showToast(`${product.name} added to cart!`, 'success');
}

// Update cart count
function updateCartCount() {
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
    const cartBadge = document.querySelector('.badge.bg-success');
    if (cartBadge) {
        cartBadge.textContent = cartCount;
    }
   
}
        function updateTimeGreeting() {
            const now = new Date();
            const hour = now.getHours();
            const greetingElement = document.getElementById('timeGreeting');
            
            let greeting;
            let icon;
            
            if (hour < 12) {
                greeting = "Good Morning! Ready to explore?";
                icon = "fas fa-sun";
            } else if (hour < 18) {
                greeting = "Good Afternoon! Find your perfect setup!";
                icon = "fas fa-cloud-sun";
            } else {
                greeting = "Good Evening! Gaming time awaits!";
                icon = "fas fa-moon";
            }
            
            greetingElement.innerHTML = `<i class="${icon} me-2"></i>${greeting}`;
        }

        async function performSearch() {
            if (!productsData)
                await loadProductData();
            const searchTerm = document.getElementById('searchInput').value.trim().toLowerCase();
            
            if (!searchTerm) {
                displaySearchMessage('Please enter a search term');
                return;
            }

            const matchedProducts = productsData.products.filter(product => 
                product.name.toLowerCase().includes(searchTerm) ||
                product.category.toLowerCase().includes(searchTerm)
            );

            displaySearchResults(matchedProducts, searchTerm);
        }

        function displaySearchResults(products, searchTerm) {
            let searchResultsHtml = '';
            
            if (products.length === 0) {
                searchResultsHtml = `
                    <div class="alert alert-warning" role="alert">
                        <i class="fas fa-exclamation-triangle me-2"></i>
                        No products found matching "<strong>${searchTerm}</strong>"
                    </div>
                `;
            } else {
                searchResultsHtml = `
                    <div class="alert alert-success" role="alert">
                        <i class="fas fa-check-circle me-2"></i>
                        Found <strong>${products.length}</strong> product(s) matching "<strong>${searchTerm}</strong>"
                    </div>
                    <div class="row g-3">
                `;
                
                products.forEach(product => {
                    const hasDiscount = product.price !== product.price;
                    const discountPercent = hasDiscount ? 
                        Math.round(((parseFloat(product.price.replace(',', '')) - parseFloat(product.price.replace(',', ''))) 
                        / parseFloat(product.price.replace(',', ''))) * 100) : 0;
                    
                    searchResultsHtml += `
                        <div class="col-md-6 col-lg-4">
                            <div class="product-card h-100" onclick="navigateToProduct(${product.id})" style="cursor: pointer;">
                                <div class="product-image mb-2 text-center">
                                    <i class="fas fa-microchip" style="font-size: 3rem; color: var(--quantum-blue);"></i>
                                </div>
                                <h6 class="text-light mt-3">${product.name}</h6>
                                <p class="text-muted small">${product.category}</p>
                                <div class="d-flex justify-content-between align-items-center">
                                    ${hasDiscount ? 
                                        `<div>
                                            <span class="product-price">${product.price}</span>
                                            <small class="text-muted text-decoration-line-through ms-2">${product.price}</small>
                                            <span class="badge bg-danger ms-2">-${discountPercent}%</span>
                                        </div>` : 
                                        `<span class="product-price">${product.price}</span>`
                                    }
                                </div>
                                <button class="btn btn-sm btn-quantum mt-3 w-100">
                                    <i class="fas fa-cart-plus me-2"></i>Add to Cart
                                </button>
                            </div>
                        </div>
                    `;
                });
                
                searchResultsHtml += '</div>';
            }

            showSearchModal(searchResultsHtml);
        }

        function showSearchModal(content) {
            const existingModal = document.getElementById('searchModal');
            if (existingModal) {
                existingModal.remove();
            }

            const modalHtml = `
                <div class="modal fade" id="searchModal" tabindex="-1" aria-labelledby="searchModalLabel" aria-hidden="true">
                    <div class="modal-dialog modal-lg">
                        <div class="modal-content" style="background-color: #2A2A2A; color: var(--light-gray);">
                            <div class="modal-header" style="border-bottom: 1px solid #404040;">
                                <h5 class="modal-title" id="searchModalLabel">
                                    <i class="fas fa-search me-2"></i>Search Results
                                </h5>
                                <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
                            </div>
                            <div class="modal-body">
                                ${content}
                            </div>
                            <div class="modal-footer" style="border-top: 1px solid #404040;">
                                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            document.body.insertAdjacentHTML('beforeend', modalHtml);
            
            const modal = new bootstrap.Modal(document.getElementById('searchModal'));
            modal.show();

            document.getElementById('searchModal').addEventListener('hidden.bs.modal', function() {
                this.remove();
            });
        }

        function displaySearchMessage(message) {
            showSearchModal(`
                <div class="alert alert-info" role="alert">
                    <i class="fas fa-info-circle me-2"></i>
                    ${message}
                </div>
            `);
        }

        function validateName(name) {
            const trimmedName = name.trim();
            if (!trimmedName) {
                return "Full name is required.";
            }
            if (trimmedName.length < 2) {
                return "Name must be at least 2 characters long.";
            }
            if (!/^[a-zA-Z\s'-]+$/.test(trimmedName)) {
                return "Name should only contain letters, spaces, hyphens, and apostrophes.";
            }
            return null;
        }

        function validateEmail(email) {
            const trimmedEmail = email.trim();
            if (!trimmedEmail) {
                return "Email address is required.";
            }
            const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailPattern.test(trimmedEmail)) {
                return "Please enter a valid email address (e.g., user@example.com).";
            }
            return null;
        }

        function validatePhone(phone) {
            const trimmedPhone = phone.trim();
            if (!trimmedPhone) {
                return "Phone number is required.";
            }
           
            const digitsOnly = trimmedPhone.replace(/[^\d]/g, '');
            if (digitsOnly.length < 10) {
                return "Phone number must contain at least 10 digits.";
            }
            if (digitsOnly.length > 15) {
                return "Phone number cannot exceed 15 digits.";
            }
            // Check for valid characters (digits, spaces, hyphens, parentheses, plus sign)
            if (!/^[0-9+\-\s\(\)]+$/.test(trimmedPhone)) {
                return "Phone number contains invalid characters. Use only digits, spaces, hyphens, parentheses, and plus sign.";
            }
            return null;
        }

        function validateMessage(message) {
            const trimmedMessage = message.trim();
            if (!trimmedMessage) {
                return "Message is required.";
            }
            if (trimmedMessage.length > 1000) {
                return "Message cannot exceed 1000 characters.";
            }
            return null;
        }

        function showErrorMessage(message) {
            const errorArea = document.getElementById('errorMessageArea');
            const successArea = document.getElementById('successMessageArea');
            
            successArea.style.display = 'none';
            
            // Show error message
            errorArea.innerHTML = `
                <div class="error-message">
                    <i class="fas fa-exclamation-triangle me-2"></i>
                    ${message}
                </div>
            `;
            errorArea.style.display = 'block';
            
            // Scroll to error message
            errorArea.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }

        function showSuccessMessage(message) {
            const errorArea = document.getElementById('errorMessageArea');
            const successArea = document.getElementById('successMessageArea');
            
            // Hide error message
            errorArea.style.display = 'none';
            
            // Show success message
            successArea.innerHTML = `
                <div class="success-message">
                    <i class="fas fa-check-circle me-2"></i>
                    ${message}
                </div>
            `;
            successArea.style.display = 'block';

            successArea.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }

        function hideMessages() {
            document.getElementById('errorMessageArea').style.display = 'none';
            document.getElementById('successMessageArea').style.display = 'none';
        }

        // Enhanced form submission with comprehensive validation
        function handleFormSubmission(event) {
            event.preventDefault();
            hideMessages();

            const form = document.getElementById('queryForm');
            const formData = new FormData(form);
            
            const name = formData.get('name');
            const email = formData.get('email');
            const phone = formData.get('phone');
            const subject = formData.get('subject');
            const message = formData.get('message');

            const nameError = validateName(name);
            const emailError = validateEmail(email);
            const phoneError = validatePhone(phone);
            const messageError = validateMessage(message);

            const errors = [];
            if (nameError) errors.push(nameError);
            if (emailError) errors.push(emailError);
            if (phoneError) errors.push(phoneError);
            if (messageError) errors.push(messageError);

            // If there are errors, display them and stop submission
            if (errors.length > 0) {
                const errorMessage = errors.length === 1 
                    ? errors[0]
                    : `Please fix the following issues:<ul style="margin: 10px 0 0 20px; padding: 0;">${errors.map(error => `<li>${error}</li>`).join('')}</ul>`;
                
                showErrorMessage(errorMessage);
                return false;
            }

            // If validation passes, show success message and reset form
            showSuccessMessage(`
                Thank you, ${name.trim()}! Your query has been submitted successfully. 
                Our customer support team will contact you at ${email.trim()} within 24 hours.
            `);

         
            form.reset();
            
            return true;
        }

        // Event listeners
        document.addEventListener('DOMContentLoaded', function() {
            loadProductData();
            updateTimeGreeting();
            setInterval(updateTimeGreeting, 60000);

            // Add hover effects to product cards
            document.querySelectorAll('.product-card').forEach(card => {
                card.addEventListener('mouseenter', function() {
                    this.style.transform = 'translateY(-5px)';
                });
                
                card.addEventListener('mouseleave', function() {
                    this.style.transform = 'translateY(-3px)';
                });
            });

            
            document.getElementById('queryForm').addEventListener('submit', handleFormSubmission);

            
            document.getElementById('searchButton').addEventListener('click', performSearch);
            document.getElementById('searchInput').addEventListener('keypress', function(e) {
                if (e.key === 'Enter') {
                    performSearch();
                }
            });

            // Real-time validation feedback
            const inputs = ['customerName', 'customerEmail', 'customerPhone', 'customerMessage'];
            inputs.forEach(inputId => {
                const input = document.getElementById(inputId);
                if (input) {
                    input.addEventListener('blur', function() {
                        let error = null;
                        const value = this.value;
                        
                        switch(inputId) {
                            case 'customerName':
                                error = validateName(value);
                                break;
                            case 'customerEmail':
                                error = validateEmail(value);
                                break;
                            case 'customerPhone':
                                error = validatePhone(value);
                                break;
                            case 'customerMessage':
                                error = validateMessage(value);
                                break;
                        }
                        
                        if (error) {
                            this.style.borderColor = '#ff4757';
                            this.style.boxShadow = '0 0 0 0.2rem rgba(255, 71, 87, 0.25)';
                        } else {
                            this.style.borderColor = '#2ed573';
                            this.style.boxShadow = '0 0 0 0.2rem rgba(46, 213, 115, 0.25)';
                        }
                    });
                    
                    input.addEventListener('focus', function() {
                        this.style.borderColor = 'var(--quantum-blue)';
                        this.style.boxShadow = '0 0 0 0.2rem rgba(0, 153, 255, 0.25)';
                    });
                }
            });

            // Enhanced hover effects for interactive elements
            document.querySelectorAll('.product-card').forEach(card => {
                card.addEventListener('mouseenter', function() {
                    this.style.transform = 'translateY(-8px) scale(1.02)';
                });
                
                card.addEventListener('mouseleave', function() {
                    this.style.transform = 'translateY(0) scale(1)';
                });
            });

            console.log('Enhanced Quantum Computer website loaded successfully!');
        });