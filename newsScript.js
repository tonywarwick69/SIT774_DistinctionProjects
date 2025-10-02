let productsData = null;

// Fetch data from JSON file
async function loadProductData() {
    try {
        const response = await fetch('./quantumComputerData.json');
        if (!response.ok) {
            throw new Error('Failed to load product data');
        }
        productsData = await response.json();
        console.log('Product data loaded successfully');
        
        // Update featured products with click functionality
        updateFeaturedProducts();
    } catch (error) {
        console.error('Error loading product data:', error);
        // Fallback to empty products array
        productsData = { products: [] };
    }
}

// News filtering functionality
        function filterNews(category) {
            const newsCards = document.querySelectorAll('#newsGrid [data-category]');
            const filterButtons = document.querySelectorAll('.filter-btn');
            
            // Update active button
            filterButtons.forEach(btn => btn.classList.remove('active'));
            event.target.classList.add('active');
            
            // Show/hide news cards
            newsCards.forEach(card => {
                if (category === 'all' || card.dataset.category === category) {
                    card.style.display = 'block';
                } else {
                    card.style.display = 'none';
                }
            });
        }
        
        // News search functionality
        async function searchNews() {
            if (!productsData) {
                await loadProductData();
            }
            const searchTerm = document.getElementById('newsSearchInput').value.toLowerCase();
            const newsCards = document.querySelectorAll('.news-card');
            
            newsCards.forEach(card => {
                const title = card.querySelector('h5').textContent.toLowerCase();
                const content = card.querySelector('p').textContent.toLowerCase();
                
                if (title.includes(searchTerm) || content.includes(searchTerm)) {
                    card.closest('.col-lg-4, .col-md-6').style.display = 'block';
                } else {
                    card.closest('.col-lg-4, .col-md-6').style.display = 'none';
                }
            });
        }
        
        // Add enter key support for search
        document.getElementById('newsSearchInput').addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                searchNews();
            }
        });
        
        // Header search functionality
        document.getElementById('searchButton').addEventListener('click', function() {
            const searchTerm = document.getElementById('searchInput').value;
            alert(`Searching for: ${searchTerm}`);
        });
        
        document.getElementById('searchInput').addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                const searchTerm = this.value;
                alert(`Searching for: ${searchTerm}`);
            }
        });
        
        console.log('News page loaded successfully!');