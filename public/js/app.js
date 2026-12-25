document.addEventListener('DOMContentLoaded', () => {
    loadEvents();
    setupModals();
});

async function loadEvents() {
    const container = document.getElementById('events-container');
    try {
        const events = await fetchAPI('/events');
        container.innerHTML = '';

        if (events.length === 0) {
            container.innerHTML = '<p>Henüz etkinlik bulunmamaktadır.</p>';
            return;
        }

        events.forEach(event => {
            const card = document.createElement('div');
            card.className = 'card event-card';

            // Calculate Quota
            const quota = event.quota || 50;
            const registered = event.registeredCount || 0;
            const percent = Math.min(100, (registered / quota) * 100);
            const isFull = registered >= quota;

            // Description (better formatted)
            const shortDesc = event.description.length > 120 ? event.description.substring(0, 120) + '...' : event.description;

            card.innerHTML = `
                <img src="${escapeHTML(event.image || categoryImage(event.category))}" alt="" class="event-img" data-id="${event.id}">
                <div style="padding: 20px;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                        <span class="category-badge ${escapeHTML(event.category)}">${escapeHTML(event.category)}</span>
                         ${isFull ? '<span class="full-badge">KONTENJAN DOLU</span>' : ''}
                    </div>
                    
                    <h3 class="event-title-click" data-id="${event.id}">${escapeHTML(event.title)}</h3>
                    
                    <div class="event-meta">
                        <p>📅 ${formatDate(event.date)}</p>
                        <p>📍 ${escapeHTML(event.location)}</p>
                    </div>

                    <p style="color: #666; font-size: 0.95rem; margin-bottom: 15px; min-height: 60px;">${escapeHTML(shortDesc)}</p>
                    
                    <div class="quota-info">
                        <div style="display:flex; justify-content:space-between; font-size:0.8rem; font-weight:600;">
                            <span>Katılımcı Durumu</span>
                            <span>${registered} / ${quota}</span>
                        </div>
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${percent}%; background-color: ${isFull ? 'var(--accent-color)' : 'var(--secondary-color)'}"></div>
                        </div>
                    </div>

                    <div class="event-actions">
                        <button class="btn btn-outline detail-btn" data-id="${event.id}" style="border: 1px solid var(--primary-color); color: var(--primary-color); background:transparent;">Detaylar</button>
                        ${isFull
                    ? `<button class="btn" disabled style="background-color: #ccc; cursor: not-allowed;">Doldu</button>`
                    : `<button class="btn register-btn" data-id="${event.id}">Kayıt Ol</button>`
                }
                    </div>
                </div>
            `;
            const img = card.querySelector('.event-img');
            img.onerror = () => { img.onerror = null; img.src = categoryImage(event.category); };
            container.appendChild(card);
        });

        attachEventListeners(events);

    } catch (error) {
        container.innerHTML = '<p>Etkinlikler yüklenirken bir hata oluştu.</p>';
        showAlert('Etkinlikler yüklenemedi', 'error');
    }
}

function attachEventListeners(events) {
    // Register Buttons
    document.querySelectorAll('.register-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation(); // Prevent triggering card click
            const eventId = e.target.getAttribute('data-id');
            openRegisterModal(eventId);
        });
    });

    // Detail Buttons & Title Clicks & Image Clicks
    const openDetail = (e) => {
        const eventId = e.target.getAttribute('data-id');
        const event = events.find(ev => ev.id == eventId);
        if (event) openDetailModal(event);
    };

    document.querySelectorAll('.detail-btn, .event-title-click, .event-img').forEach(el => {
        el.addEventListener('click', openDetail);
    });
}

function setupModals() {
    // Register Modal
    const regModal = document.getElementById('register-modal');
    const closeReg = document.getElementById('close-modal');
    closeReg.onclick = () => regModal.style.display = 'none';

    // Detail Modal
    const detailModal = document.getElementById('detail-modal');
    const closeDetail = document.getElementById('close-detail-modal');
    closeDetail.onclick = () => detailModal.style.display = 'none';

    window.onclick = (event) => {
        if (event.target == regModal) regModal.style.display = 'none';
        if (event.target == detailModal) detailModal.style.display = 'none';
    };

    // Register Form Handling
    const form = document.getElementById('register-form');
    form.onsubmit = async (e) => {
        e.preventDefault();
        const eventId = document.getElementById('reg-event-id').value;
        const studentName = document.getElementById('student-name').value;
        const studentNumber = document.getElementById('student-number').value;

        try {
            await fetchAPI('/register', {
                method: 'POST',
                body: JSON.stringify({ eventId, studentName, studentNumber })
            });
            showAlert('Başarıyla kayıt oldunuz!');
            regModal.style.display = 'none';
            form.reset();
            loadEvents(); // Reload to update quota
        } catch (error) {
            showAlert('Kayıt başarısız: ' + error.message, 'error');
        }
    };
}

function openRegisterModal(eventId) {
    document.getElementById('reg-event-id').value = eventId;
    document.getElementById('register-modal').style.display = 'block';
}

function openDetailModal(event) {
    const modal = document.getElementById('detail-modal');
    document.getElementById('detail-title').textContent = event.title;
    document.getElementById('detail-category').textContent = event.category || 'Genel';
    const imgEl = document.getElementById('detail-image');
    imgEl.onerror = () => { imgEl.onerror = null; imgEl.src = categoryImage(event.category); };
    imgEl.src = event.image || categoryImage(event.category);
    document.getElementById('detail-date').textContent = formatDate(event.date);
    document.getElementById('detail-location').textContent = event.location;
    document.getElementById('detail-desc').textContent = event.description;

    // Set register button in detail modal
    const regBtn = document.getElementById('detail-register-btn');
    const isFull = (event.registeredCount || 0) >= (event.quota || 50);

    if (isFull) {
        regBtn.textContent = 'Kontenjan Dolu';
        regBtn.disabled = true;
        regBtn.style.backgroundColor = '#ccc';
        regBtn.style.cursor = 'not-allowed';
    } else {
        regBtn.textContent = 'Bu Etkinliğe Kayıt Ol';
        regBtn.disabled = false;
        regBtn.style.backgroundColor = ''; // Reset to default CSS
        regBtn.style.cursor = 'pointer';
        regBtn.onclick = () => {
            modal.style.display = 'none';
            openRegisterModal(event.id);
        };
    }

    modal.style.display = 'block';
}
