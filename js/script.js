// At the very top of script.js
if (typeof sb === 'undefined') {
    console.error("CRITICAL ERROR: 'sb' is missing. script.js loaded before supabase.js or supabase.js failed.");
    alert("Error: Website configuration failed to load. Check console.");
}

// ... rest of your code ...

// --- 1. GLOBAL VARIABLES ---
let currentUser = null;
let currentProfile = null;
let allMovies = []; // Local cache of fetched movies

// --- 2. INITIALIZATION & AUTH CHECK ---
document.addEventListener('DOMContentLoaded', async () => {
    
    // Check Session
    const { data: { session } } = await sb.auth.getSession();

    if (!session) {
        // If not logged in, redirect to Auth page (unless we are already there)
        if (!window.location.href.includes('auth.html')) {
            window.location.href = 'auth.html';
        }
        return;
    }

    currentUser = session.user;
    
    // Fetch User Profile (to check Premium Status)
    await fetchProfile();

    // Determine Page Logic
    if (document.getElementById('admin-movie-list')) {
        await fetchMovies();
        renderAdminTable();
    } 
    else if (document.getElementById('trending-container')) {
        await fetchMovies(); // Fetch from Cloud
        renderUserMovies();  // Draw to Screen
        updateUIForPremium(); // Update "Subscribe" button
    }
    else if (document.getElementById('movies-grid-container')) {
        await fetchMovies();
        initSearchPage();
    }
    else if (document.getElementById('video-player')) {
        // Protect the Watch Page
        if (!currentProfile.is_premium) {
            alert("This content is for Premium Members only.");
            window.location.href = "index.html";
        } else {
            await fetchMovies(); // Need movie list to find the specific one
            loadWatchPage();
        }
    }
});

// --- 3. DATABASE FUNCTIONS (SUPABASE) ---

// Get User Profile
async function fetchProfile() {
    const { data, error } = await sb
        .from('profiles')
        .select('*')
        .eq('id', currentUser.id)
        .single();

    if (error) {
        console.error('Error fetching profile:', error);
    } else {
        currentProfile = data;
        
        // --- NEW EXPIRATION CHECK ---
        if (currentProfile.is_premium && currentProfile.subscription_end) {
            const expiryDate = new Date(currentProfile.subscription_end);
            const today = new Date();

            if (today > expiryDate) {
                // Subscription has EXPIRED!
                console.log("Subscription expired on:", expiryDate);
                
                // 1. Update local status so UI shows "Subscribe"
                currentProfile.is_premium = false; 
                
                // 2. Optional: Update DB to false so we don't check dates next time
                await sb.from('profiles').update({ is_premium: false }).eq('id', currentUser.id);
            } else {
                console.log("Subscription active. Days left:", Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24)));
            }
        }
    }
}
// Get All Movies
async function fetchMovies() {
    const { data, error } = await sb
        .from('movies')
        .select('*')
        .order('created_at', { ascending: false });

    if (error) {
        alert('Error loading movies');
        console.error(error);
    } else {
        allMovies = data;
    }
}

// Add Movie (Admin)
async function addMovie() {
    const title = document.getElementById('new-title').value;
    const img = document.getElementById('new-img').value;
    const cat = document.getElementById('new-cat').value;
    let video = document.getElementById('new-video').value;

    if (!title || !img || !video) {
        alert('Please fill all fields');
        return;
    }

    // Fix YouTube Link
    if (video.includes("watch?v=")) video = video.replace("watch?v=", "embed/");

    const { error } = await sb
        .from('movies')
        .insert([{ title, poster_url: img, category: cat, video_url: video }]);

    if (error) {
        alert('Error saving movie: ' + error.message);
    } else {
        alert('Movie added to Cloud!');
        closeModal();
        location.reload(); // Refresh to show new data
    }
}

// Delete Movie (Admin)
async function deleteMovie(id) {
    if (confirm('Permanently delete this movie from the cloud?')) {
        const { error } = await sb.from('movies').delete().eq('id', id);
        
        if (error) alert('Error: ' + error.message);
        else {
            // Remove from local array and update UI instantly
            allMovies = allMovies.filter(m => m.id !== id);
            renderAdminTable();
        }
    }
}

// --- 4. RENDER FUNCTIONS (UI) ---

function renderUserMovies() {
    const container = document.getElementById('trending-container');
    const newContainer = document.getElementById('new-container');
    if(!container) return;

    container.innerHTML = '';
    newContainer.innerHTML = '';

    allMovies.forEach(movie => {
        const cardHTML = createMovieCard(movie);
        container.innerHTML += cardHTML;
        newContainer.innerHTML += cardHTML; 
    });
}

function createMovieCard(movie) {
    return `
        <div class="movie-card" onclick="goToWatch(${movie.id})">
            <img src="${movie.poster_url}" alt="${movie.title}">
            <div class="overlay">
                <h4>${movie.title}</h4>
                <p style="font-size:0.8rem; color:#ccc;">${movie.category}</p>
                <button class="btn btn-primary" style="margin-top:5px; font-size:0.7rem; padding:5px 10px;">Play</button>
            </div>
        </div>
    `;
}

// --- ADMIN FUNCTIONS ---

function renderAdminTable() {
    const tbody = document.getElementById('admin-movie-list');
    const countLabel = document.getElementById('total-movies-count');
    
    tbody.innerHTML = '';
    countLabel.innerText = allMovies.length;

    allMovies.forEach((movie) => {
        // We added the Edit Icon (fa-edit) below
        tbody.innerHTML += `
            <tr>
                <td>
                    <img src="${movie.poster_url}" class="movie-thumb">
                    ${movie.title}
                </td>
                <td>${movie.category}</td>
                <td>
                    <i class="fas fa-edit action-icon" onclick="openEditModal(${movie.id})" style="margin-right: 15px;"></i>
                    <i class="fas fa-trash action-icon" onclick="deleteMovie(${movie.id})"></i>
                </td>
            </tr>
        `;
    });
}

// 1. OPEN MODAL FOR ADDING (CLEAR EVERYTHING)
function openModal() {
    document.getElementById('add-modal').classList.remove('hidden');
    document.getElementById('modal-title').innerText = "Add New Movie";
    document.getElementById('edit-id').value = ""; // Clear ID
    
    // Clear Inputs
    document.getElementById('new-title').value = "";
    document.getElementById('new-img').value = "";
    document.getElementById('new-video').value = "";
    document.getElementById('new-cat').value = "";
}

// 2. OPEN MODAL FOR EDITING (FILL EVERYTHING)
function openEditModal(id) {
    const movie = allMovies.find(m => m.id === id);
    if (!movie) return;

    document.getElementById('add-modal').classList.remove('hidden');
    document.getElementById('modal-title').innerText = "Edit Movie Details";
    document.getElementById('edit-id').value = movie.id; // Save ID

    // Fill Inputs with existing data
    document.getElementById('new-title').value = movie.title;
    document.getElementById('new-img').value = movie.poster_url;
    document.getElementById('new-video').value = movie.video_url;
    document.getElementById('new-cat').value = movie.category;
}

function closeModal() { document.getElementById('add-modal').classList.add('hidden'); }

// 3. SMART SAVE FUNCTION (DECIDES WHETHER TO ADD OR UPDATE)
async function saveMovie() {
    const id = document.getElementById('edit-id').value; // Check hidden ID
    const title = document.getElementById('new-title').value;
    const img = document.getElementById('new-img').value;
    const cat = document.getElementById('new-cat').value;
    let video = document.getElementById('new-video').value;

    if (!title || !img || !video) {
        alert('Please fill all fields');
        return;
    }

    if (video.includes("watch?v=")) video = video.replace("watch?v=", "embed/");

    try {
        if (id) {
            // --- UPDATE MODE ---
            const { error } = await sb
                .from('movies')
                .update({ title, poster_url: img, category: cat, video_url: video })
                .eq('id', id);

            if (error) throw error;
            alert('Movie Updated Successfully!');
        
        } else {
            // --- CREATE MODE ---
            const { error } = await sb
                .from('movies')
                .insert([{ title, poster_url: img, category: cat, video_url: video }]);

            if (error) throw error;
            alert('Movie Added Successfully!');
        }

        closeModal();
        location.reload(); // Refresh to show changes

    } catch (err) {
        alert('Error saving movie: ' + err.message);
    }
}

// --- 5. LOGIC & GATEKEEPER ---

// Update UI if user is Premium
function updateUIForPremium() {
    if (currentProfile && currentProfile.is_premium) {
        const subBtn = document.getElementById('subscribe-btn');
        if (subBtn) {
            subBtn.innerHTML = "👑 Premium Member";
            subBtn.classList.remove('btn-orange');
            subBtn.classList.add('btn-primary');
            subBtn.onclick = null; // Remove Paystack click
        }
        
        // Hide Admin Panel link if email is not yours (Optional security)
        // Change 'admin@test.com' to your email
        if (currentUser.email !== 'admin@test.com') {
            const adminLink = document.querySelector('.admin-link');
            if(adminLink) adminLink.style.display = 'none';
        }
    }
}

function goToWatch(id) {
    if (currentProfile.is_premium) {
        window.location.href = `watch.html?id=${id}`;
    } else {
        localStorage.setItem('pending_movie_id', id);
        alert("🔒 Premium Content. Please Subscribe to watch.");
        payWithPaystack();
    }
}

// --- 6. PAGE SPECIFIC (Search & Watch) ---

function initSearchPage() {
    const grid = document.getElementById('movies-grid-container');
    const searchInput = document.getElementById('search-input');

    const renderGrid = (list) => {
        grid.innerHTML = '';
        if(list.length === 0) grid.innerHTML = '<p style="color:gray;">No movies found.</p>';
        list.forEach(movie => {
            grid.innerHTML += createMovieCard(movie);
        });
    };

    renderGrid(allMovies);

    searchInput.addEventListener('input', (e) => {
        const term = e.target.value.toLowerCase();
        const filtered = allMovies.filter(m => 
            m.title.toLowerCase().includes(term) || 
            (m.category && m.category.toLowerCase().includes(term))
        );
        renderGrid(filtered);
    });
}

function loadWatchPage() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    const movie = allMovies.find(m => m.id == id);

    if (movie) {
        document.getElementById('video-player').src = movie.video_url + "?autoplay=1";
        document.getElementById('video-title').innerText = movie.title;
        document.getElementById('video-cat').innerText = movie.category || 'Movie';
        document.title = "Watching: " + movie.title;
    } else {
        document.querySelector('.player-container').innerHTML = "<h1>Movie not found.</h1>";
    }
}

// --- 7. PAYSTACK ---

// --- 7. PAYSTACK (FIXED) ---

function payWithPaystack() {
    // 1. Safety Check: User must be logged in
    if (!currentUser || !currentUser.email) {
        alert("Error: User email not found. Please log in again.");
        return;
    }

    console.log("Initializing Paystack for:", currentUser.email);

    let handler = PaystackPop.setup({
        key: 'pk_test_df92fb29bdcfe4a1c91c49f0ba4f63c85790817b', // <--- PASTE YOUR KEY HERE
        email: currentUser.email,
        amount: 5000 * 100, // 5000 Naira
        currency: 'NGN',
        ref: '' + Math.floor((Math.random() * 1000000000) + 1),
        
        // Fix: Removed 'async' keyword here to satisfy Paystack requirements
        callback: function(response) {
            console.log("Payment complete! Reference:", response.reference);
            alert('Payment Successful! Activating Premium...');
            
            // Call the async function separately
            activatePremium(); 
        },
        
        onClose: function() {
            alert('Transaction cancelled.');
        }
    });

    handler.openIframe();
}

// Separate function to handle the database update
async function activatePremium() {
    try {
        // 1. Calculate the date 30 days from now
        const today = new Date();
        const thirtyDaysLater = new Date(today);
        thirtyDaysLater.setDate(today.getDate() + 30); // Add 30 Days

        // 2. Update Database with the Expiry Date
        const { error } = await sb
            .from('profiles')
            .update({ 
                is_premium: true,
                subscription_end: thirtyDaysLater.toISOString() // Save the specific date
            })
            .eq('id', currentUser.id);

        if (error) throw error;

        console.log("Subscription activated until:", thirtyDaysLater);
        
        // 3. Handle Redirect
        const pendingId = localStorage.getItem('pending_movie_id');
        if (pendingId) {
            localStorage.removeItem('pending_movie_id');
            window.location.href = `watch.html?id=${pendingId}`;
        } else {
            location.reload();
        }

    } catch (err) {
        console.error('Database Error:', err);
        alert('Error updating subscription. Contact support.');
    }
}

// --- 8. HELPERS ---
// function openModal() { document.getElementById('add-modal').classList.remove('hidden'); }
// function closeModal() { document.getElementById('add-modal').classList.add('hidden'); }

// Sign Out
async function signOut() {
    await sb.auth.signOut();
    window.location.href = 'auth.html';
}