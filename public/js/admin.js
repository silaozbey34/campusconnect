document.addEventListener('DOMContentLoaded', () => {
    if (!isAdmin()) {
        window.location.href = 'login.html';
        return;
    }
    loadAdminEvents();
    setupRegModal();
});

async function loadAdminEvents() {
    const list = document.getElementById('admin-events-list');
    try {
        const events = await fetchAPI('/events');

        if (events.length === 0) {
            list.innerHTML = '<p>Hiç etkinlik yok.</p>';
            return;
        }

        let html = '<table style="width:100%; border-collapse: collapse;">';
        html += '<thead><tr style="text-align:left; border-bottom:2px solid #ddd;"><th style="padding:10px;">Başlık</th><th style="padding:10px;">Tarih</th><th style="padding:10px;">İşlemler</th></tr></thead><tbody>';

        events.forEach(event => {
            html += `
                <tr style="border-bottom:1px solid #eee;">
                    <td style="padding:10px;">${escapeHTML(event.title)}</td>
                    <td style="padding:10px;">${formatDate(event.date)}</td>
                    <td style="padding:10px;">
                        <button onclick="viewRegistrations(${event.id})" class="btn" style="padding:5px 10px; font-size:0.9rem; margin-right:5px;">Katılımcılar</button>
                        <a href="event-form.html?id=${event.id}" class="btn" style="padding:5px 10px; font-size:0.9rem; background-color:#ff9800; margin-right:5px;">Düzenle</a>
                        <button onclick="deleteEvent(${event.id})" class="btn btn-danger" style="padding:5px 10px; font-size:0.9rem;">Sil</button>
                    </td>
                </tr>
            `;
        });
        html += '</tbody></table>';
        list.innerHTML = html;

    } catch (error) {
        list.innerHTML = '<p>Listelenirken hata oluştu.</p>';
        showAlert('Hata: ' + error.message, 'error');
    }
}

async function deleteEvent(id) {
    if (!confirm('Bu etkinliği silmek istediğinize emin misiniz?')) return;

    try {
        await fetchAPI(`/events/${id}`, { method: 'DELETE' });
        showAlert('Etkinlik silindi.');
        loadAdminEvents();
    } catch (error) {
        showAlert('Silme başarısız: ' + error.message, 'error');
    }
}

async function viewRegistrations(eventId) {
    const tbody = document.getElementById('registrations-tbody');
    const modal = document.getElementById('registrations-modal');

    tbody.innerHTML = '<tr><td colspan="3">Yükleniyor...</td></tr>';
    modal.style.display = 'block';

    try {
        const regs = await fetchAPI(`/registrations/${eventId}`); // Admin protected

        if (regs.length === 0) {
            tbody.innerHTML = '<tr><td colspan="3">Henüz kayıt yok.</td></tr>';
            return;
        }

        tbody.innerHTML = regs.map(r => `
            <tr style="border-bottom:1px solid #eee;">
                <td style="padding:10px;">${escapeHTML(r.studentNumber)}</td>
                <td style="padding:10px;">${escapeHTML(r.studentName)}</td>
                <td style="padding:10px;">${new Date(r.registeredAt).toLocaleString('tr-TR')}</td>
            </tr>
        `).join('');

    } catch (error) {
        tbody.innerHTML = `<tr><td colspan="3" style="color:red;">Hata: ${escapeHTML(error.message)}</td></tr>`;
    }
}

function setupRegModal() {
    const modal = document.getElementById('registrations-modal');
    const closeBtn = document.getElementById('close-reg-modal');

    closeBtn.onclick = () => modal.style.display = 'none';
    window.onclick = (e) => {
        if (e.target == modal) modal.style.display = 'none';
    };
}
