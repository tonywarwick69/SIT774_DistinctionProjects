 let currentProduct = null;
        let cart = JSON.parse(localStorage.getItem('cart')) || [];
        let productsData = null;

        // Get product ID from URL parameters
        function getProductIdFromURL() {
            const urlParams = new URLSearchParams(window.location.search);
            return parseInt(urlParams.get('id'));
        }

        // Load product data
        async function loadProductData() {
            try {
                 const response = await fetch('./quantumComputerData.json');
                if (!response.ok) {
                    throw new Error('Failed to load product data');
                }
                productsData = await response.json();
                const productId = getProductIdFromURL();
                if (!productId) {
                    showError();
                    return;
                }

                // Find product in data
                currentProduct = productsData.products.find(p => p.id === productId);
                
                if (!currentProduct) {
                    showError();
                    return;
                }

                displayProduct(currentProduct);
                hideLoading();
                
            } catch (error) {
                console.error('Error loading product data:', error);
                showError();
            }
        }

        // Display product information
        function displayProduct(product) {
            // Update breadcrumb
            document.getElementById('breadcrumbProduct').textContent = product.name;
            
            // Update page title
            document.title = `${product.name} - Quantum Computer`;
            
            // Update product image
            const productImage = document.getElementById('productImage');
            productImage.src = product.image;
            productImage.alt = product.name;
            
            // Update product details
            document.getElementById('productTitle').textContent = product.name;
            document.getElementById('productCategory').textContent = product.category;
            
            // Update rating
            updateRatingDisplay(product.rating);
            
            // Update pricing
            updatePricing(product);
            
            // Update specifications
            updateSpecifications(product.specifications || {});
        }

        // Update rating display
        function updateRatingDisplay(rating) {
            const ratingContainer = document.getElementById('productRating');
            const ratingText = document.getElementById('ratingText');
            
            let starsHTML = '';
            for (let i = 1; i <= 5; i++) {
                if (i <= Math.floor(rating)) {
                    starsHTML += '<i class="fas fa-star"></i>';
                } else if (i - 0.5 <= rating) {
                    starsHTML += '<i class="fas fa-star-half-alt"></i>';
                } else {
                    starsHTML += '<i class="far fa-star"></i>';
                }
            }
            
            ratingContainer.innerHTML = starsHTML;
            ratingText.textContent = `${rating.toFixed(1)} out of 5`;
        }

        // Update pricing display
        function updatePricing(product) {
            const currentPrice = document.getElementById('currentPrice');
            const originalPrice = document.getElementById('originalPrice');
            const discountBadge = document.getElementById('discountBadge');
            
            currentPrice.textContent = `${product.discountPrice.toFixed(2)}`;
            
            if (product.discountPrice < product.price) {
                originalPrice.textContent = `${product.price.toFixed(2)}`;
                originalPrice.classList.remove('d-none');
                
                const discountPercent = Math.round(((product.price - product.discountPrice) / product.price) * 100);
                discountBadge.textContent = `-${discountPercent}%`;
                discountBadge.classList.remove('d-none');
            }
        }

        // Update specifications display
        function updateSpecifications(specs) {
            const specsList = document.getElementById('specificationsList');
            let specsHTML = '';
            
            for (const [key, value] of Object.entries(specs)) {
                specsHTML += `
                    <li>
                        <span class="spec-label">${key}:</span>
                        <span class="spec-value">${value}</span>
                    </li>
                `;
            }
            
            specsList.innerHTML = specsHTML;
        }

        // Show loading state
        function showLoading() {
            document.getElementById('loadingSpinner').classList.remove('d-none');
            document.getElementById('productDetails').classList.add('d-none');
            document.getElementById('errorMessage').classList.add('d-none');
        }

        // Hide loading state
        function hideLoading() {
            document.getElementById('loadingSpinner').classList.add('d-none');
            document.getElementById('productDetails').classList.remove('d-none');
            document.getElementById('errorMessage').classList.add('d-none');
        }

        // Show error message
        function showError() {
            document.getElementById('loadingSpinner').classList.add('d-none');
            document.getElementById('productDetails').classList.add('d-none');
            document.getElementById('errorMessage').classList.remove('d-none');
        }

        // Quantity controls
        function increaseQuantity() {
            const quantityInput = document.getElementById('quantityInput');
            const currentValue = parseInt(quantityInput.value);
            if (currentValue < 10) {
                quantityInput.value = currentValue + 1;
            }
        }

        function decreaseQuantity() {
            const quantityInput = document.getElementById('quantityInput');
            const currentValue = parseInt(quantityInput.value);
            if (currentValue > 1) {
                quantityInput.value = currentValue - 1;
            }
        }

        // Cart functionality
        function addToCart() {
            if (!currentProduct) return;
            
            const quantity = parseInt(document.getElementById('quantityInput').value);
            const existingItemIndex = cart.findIndex(item => item.id === currentProduct.id);
            
            if (existingItemIndex >= 0) {
                cart[existingItemIndex].quantity += quantity;
            } else {
                cart.push({
                    id: currentProduct.id,
                    name: currentProduct.name,
                    price: currentProduct.discountPrice,
                    image: currentProduct.image,
                    quantity: quantity
                });
            }
            
            localStorage.setItem('cart', JSON.stringify(cart));
            updateCartCount();
            showToast(`${currentProduct.name} added to cart!`, 'success');
        }

        function buyNow() {
            addToCart();
            showToast('Redirecting to checkout...', 'info');
            // In a real application, this would redirect to the checkout page
            setTimeout(() => {
            }, 1500);
        }

        function addToWishlist() {
            if (!currentProduct) return;
            showToast(`${currentProduct.name} added to wishlist!`, 'success');
        }

        // Update cart count
        function updateCartCount() {
            const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
            document.getElementById('cartCount').textContent = cartCount;
        }

        // Toast notification function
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

        // Search functionality 
        function performSearch() {
            const searchTerm = document.getElementById('searchInput').value.trim();
            if (searchTerm) {
                showToast(`Searching for "${searchTerm}"...`, 'info');
                
                setTimeout(() => {
                    window.location.href = `index.html?search=${encodeURIComponent(searchTerm)}`;
                }, 1000);
            }
        }

        // Event listeners
        document.getElementById('searchButton').addEventListener('click', performSearch);
        document.getElementById('searchInput').addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                performSearch();
            }
        });

        // Quantity input validation
        document.getElementById('quantityInput').addEventListener('change', function() {
            const value = parseInt(this.value);
            if (isNaN(value) || value < 1) {
                this.value = 1;
            } else if (value > 10) {
                this.value = 10;
            }
        });

        // Initialize page
        document.addEventListener('DOMContentLoaded', function() {
            updateCartCount();
            loadProductData();
        });