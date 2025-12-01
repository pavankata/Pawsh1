document.addEventListener("DOMContentLoaded", () => {
    // --- GLOBAL CONFIGURATION ---
    const API_URL = 'http://localhost:5000'; 
    const token = localStorage.getItem('token');
    const username = localStorage.getItem('username');

    // List of pages that require the user to be logged in (e.g., to use Add Pet form)
    const strictlyProtected = ['dashboard.html', 'add-pet.html']; 

    // --- DOM Elements ---
    const messageArea = document.getElementById('message-area');
    const navLinks = document.getElementById('nav-links');
    const petsGrid = document.getElementById('pets-grid');
    const filterBtn = document.getElementById('filter-btn');
    
    // --- Initial Filter Element IDs ---
    const filterType = document.getElementById('filter-type');
    const filterColor = document.getElementById('filter-color');
    const filterGender = document.getElementById('filter-gender');


    // --- GLOBAL: Message Handling ---
    const showMessage = (message, type = 'error') => {
        if (messageArea) {
            messageArea.textContent = message;
            messageArea.className = type === 'error' ? 'message-error' : 'message-success';
        }
    };

    // --- Authorization Check on Load for Protected Pages ---
    const currentPage = window.location.pathname.split('/').pop();
    if (strictlyProtected.includes(currentPage) && !token) {
        window.location.href = './login.html'; 
        return; 
    }

    // --- 1. SIGNUP PAGE LOGIC (Remains the same) ---
    const signupForm = document.getElementById('signup-form');
    if (signupForm) {
        signupForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            showMessage('Sending registration...', 'success');
            
            const formData = new FormData(signupForm);
            
            const purposeArray = [];
            formData.getAll('purpose').forEach(p => purposeArray.push(p));
            
            const data = {
                username: formData.get('username'),
                email: formData.get('email'),
                phone: formData.get('phone'),
                password: formData.get('password'),
                ownsPet: formData.get('ownsPet'),
                experience: formData.get('experience'),
                purpose: purposeArray 
            };

            try {
                const response = await fetch(`${API_URL}/api/users/register`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });
                
                const result = await response.json();

                if (!response.ok) {
                    throw new Error(result.message); 
                }

                showMessage(result.message, 'success');
                
                setTimeout(() => {
                    window.location.href = './login.html'; 
                }, 2000);

            } catch (err) {
                showMessage(err.message, 'error');
            }
        });
    }

    // --- 2. LOGIN PAGE LOGIC (Remains the same) ---
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            showMessage('Logging in...', 'success');

            const formData = new FormData(loginForm);
            const data = Object.fromEntries(formData.entries());

            try {
                const response = await fetch(`${API_URL}/api/users/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });
                
                const result = await response.json();

                if (!response.ok) {
                    throw new Error(result.message);
                }

                localStorage.setItem('token', result.token);
                localStorage.setItem('username', result.user.username);
                
                showMessage('Login successful! Redirecting...', 'success');
                setTimeout(() => {
                    window.location.href = './index.html'; 
                }, 1000);

            } catch (err) {
                showMessage(err.message, 'error');
            }
        });
    }

    // --- 3. NAVBAR & LOGOUT LOGIC (Remains the same) ---
    if (navLinks) {
        if (token && username) {
            navLinks.innerHTML = `
                <li><a href="index.html" class="active">Home</a></li>
                <li><a href="dashboard.html">Dashboard</a></li>
                <li><a href="add-pet.html">Add a Pet</a></li>
                <li><a href="#" id="logout-btn" class="btn btn-secondary">Logout (${username})</a></li>
            `;
            
            const logoutBtn = document.getElementById('logout-btn');
            if (logoutBtn) {
                logoutBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    localStorage.removeItem('token');
                    localStorage.removeItem('username');
                    window.location.href = './index.html'; 
                });
            }
        }
    }
    
    // --- 4. PET FETCHING LOGIC (The New Filter Functionality) ---

    // Function to fetch pets based on filters
    async function fetchPets(filters = {}) {
        if (!petsGrid) return; 

        petsGrid.innerHTML = '<p style="text-align: center; color: #4a90e2;">Loading available pets...</p>';

        const params = new URLSearchParams();
        if (filters.type && filters.type !== 'all') params.append('animalType', filters.type);
        if (filters.color && filters.color !== 'all') params.append('color', filters.color);
        if (filters.gender && filters.gender !== 'all') params.append('gender', filters.gender);

        const queryString = params.toString();
        const url = `${API_URL}/api/pets${queryString ? '?' + queryString : ''}`;
        
        try {
            const response = await fetch(url);
            
            if (!response.ok) {
                throw new Error('Failed to fetch pets. Server not running or internal error.');
            }
            
            const pets = await response.json();

            petsGrid.innerHTML = '';
            if (pets.length === 0) {
                petsGrid.innerHTML = '<p style="text-align: center;">No pets match your filter criteria.</p>';
                return;
            }

            pets.forEach(pet => {
                const card = document.createElement('div');
                card.className = 'pet-card';
                card.innerHTML = `
                    <img src="${pet.photos[0] ? `${API_URL}/${pet.photos[0]}` : 'https://i.ibb.co/68H8Jk9/placeholder.jpg'}" alt="${pet.name}">
                    <h4>${pet.name} (${pet.breed})</h4>
                    <p>Age: ${pet.age || 'N/A'} yrs | Color: ${pet.color}</p>
                    <span class="status-badge">${pet.listingType.toUpperCase()}</span>
                `;
                petsGrid.appendChild(card);
            });

        } catch (err) {
            petsGrid.innerHTML = `<p style="color:red; text-align: center;">Error loading pets. Ensure backend is running.</p>`;
            console.error("Pet Fetch Error:", err);
        }
    }

    // Event listener for the Apply Filters button
    if (filterBtn) {
        filterBtn.addEventListener('click', () => {
            const currentFilters = {
                type: filterType ? filterType.value : 'all',
                color: filterColor ? filterColor.value : 'all',
                gender: filterGender ? filterGender.value : 'all',
            };
            fetchPets(currentFilters);
        });
    }
    
    // Load pets on initial page load (without filters) only if a grid exists
    if (petsGrid) {
        fetchPets({});
    }

    // --- 5. ADD PET FORM LOGIC (Placeholder for the actual file submission) ---
    const addPetForm = document.getElementById('add-pet-form');
    if (addPetForm) {
        addPetForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            showMessage('Submitting pet for review...', 'success');

            const formData = new FormData(addPetForm); 
            
            const userToken = localStorage.getItem('token');
            if (!userToken) {
                showMessage('Error: You must be logged in to list a pet.', 'error');
                return;
            }

            try {
                const response = await fetch(`${API_URL}/api/pets/create`, {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${userToken}` },
                    body: formData 
                });

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(result.message);
                }

                addPetForm.reset();
                showMessage('Pet successfully submitted! It is pending admin approval.', 'success');

            } catch (err) {
                showMessage(err.message || 'An unknown error occurred during submission.', 'error');
                console.error(err);
            }
        });
    }
});