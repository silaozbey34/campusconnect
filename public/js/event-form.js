document.addEventListener('DOMContentLoaded', () => {
    if (!isAdmin()) {
        window.location.href = 'login.html';
        return;
    }

    const urlParams = new URLSearchParams(window.location.search);
    const eventId = urlParams.get('id');

    if (eventId) {
        document.getElementById('page-title').textContent = 'Etkinlik Düzenle';
        document.getElementById('submit-btn').textContent = 'Güncelle';
        loadEventDetails(eventId);
    }

    document.getElementById('event-form').addEventListener('submit', (e) => handleFormSubmit(e, eventId));
});

async function loadEventDetails(id) {
    try {
        const event = await fetchAPI(`/events/${id}`);
        document.getElementById('title').value = event.title;
        document.getElementById('category').value = event.category || 'Genel'; // Default to Genel
        document.getElementById('date').value = event.date;
        document.getElementById('location').value = event.location;
        document.getElementById('quota').value = event.quota || 50; // Quota
        document.getElementById('image').value = event.image || '';
        document.getElementById('description').value = event.description;
    } catch (error) {
        showAlert('Etkinlik detayları yüklenemedi: ' + error.message, 'error');
    }
}

async function handleFormSubmit(e, id) {
    e.preventDefault();

    const data = {
        title: document.getElementById('title').value,
        category: document.getElementById('category').value,
        date: document.getElementById('date').value,
        location: document.getElementById('location').value,
        quota: document.getElementById('quota').value, // Quota
        image: document.getElementById('image').value,
        description: document.getElementById('description').value
    };

    try {
        if (id) {
            // Update
            await fetchAPI(`/events/${id}`, {
                method: 'PUT',
                body: JSON.stringify(data)
            });
            showAlert('Etkinlik güncellendi!');
        } else {
            // Create
            await fetchAPI('/events', {
                method: 'POST',
                body: JSON.stringify(data)
            });
            showAlert('Etkinlik oluşturuldu!');
        }

        setTimeout(() => {
            window.location.href = 'admin.html';
        }, 1500);

    } catch (error) {
        showAlert('İşlem başarısız: ' + error.message, 'error');
    }
}
