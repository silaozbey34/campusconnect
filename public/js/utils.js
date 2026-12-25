const API_BASE = '/api';

/**
 * Fetch wrapper to handle common logic
 */
async function fetchAPI(endpoint, options = {}) {
    try {
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers
        };

        const token = sessionStorage.getItem('adminToken');
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        let url = `${API_BASE}${endpoint}`;
        if (!options.method || options.method === 'GET') {
            const separator = url.includes('?') ? '&' : '?';
            url += `${separator}_t=${Date.now()}`;
        }

        const response = await fetch(url, {
            ...options,
            headers
        });

        const data = await response.json();

        if (!response.ok) {
            // Oturum süresi dolduysa giriş sayfasına yönlendir
            if (response.status === 401 && token) {
                sessionStorage.removeItem('adminToken');
                window.location.href = 'login.html';
            }
            throw new Error(data.error || 'Bir hata oluştu.');
        }

        return data;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

/**
 * Show alert message
 */
function showAlert(message, type = 'success') {
    const alertBox = document.getElementById('alert-box');
    if (!alertBox) return;

    alertBox.textContent = message;
    alertBox.className = `alert ${type === 'error' ? 'error' : ''}`;
    alertBox.style.display = 'block';

    setTimeout(() => {
        alertBox.style.display = 'none';
    }, 3000);
}

/**
 * Check if user is logged in (admin)
 */
function isAdmin() {
    return Boolean(sessionStorage.getItem('adminToken'));
}

/**
 * Escape user input before adding it to HTML
 */
function escapeHTML(value) {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return String(value ?? '').replace(/[&<>"']/g, (c) => map[c]);
}

/**
 * Default image for a category
 */
function categoryImage(category) {
    const files = { 'Kariyer': 'kariyer', 'Sosyal': 'sosyal', 'Teknoloji': 'teknoloji', 'Eğitim': 'egitim', 'Genel': 'genel' };
    return `/img/${files[category] || 'genel'}.svg`;
}

/**
 * Format date
 */
function formatDate(dateString) {
    const options = { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    return new Date(dateString).toLocaleDateString('tr-TR', options);
}

// Add logout button listener if exists
document.addEventListener('DOMContentLoaded', () => {
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        if (!isAdmin()) {
            logoutBtn.style.display = 'none';
        }
        logoutBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            await fetchAPI('/logout', { method: 'POST' }).catch(() => {});
            sessionStorage.removeItem('adminToken');
            window.location.href = 'index.html';
        });
    }
});
