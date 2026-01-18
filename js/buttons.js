import { appData } from './script.js';
import { renderEventList, activeEventId, showEventDetails } from './events.js';

export function initButtons() {
    const modal = document.getElementById('eventModal');
    const form = document.getElementById('createEventForm');
    const modalTitle = modal.querySelector('h2');
    const btnCreate = document.getElementById('btnCreateEvent');
    const btnEdit = document.getElementById('btnEditEvent');
    const btnDelete = document.getElementById('btnDeleteEvent');
    const btnCancel = document.getElementById('btnCancel');

    const closeModal = () => {
        modal.classList.remove('active');
        form.reset();
    };

    btnCancel?.addEventListener('click', closeModal);

    btnCreate?.addEventListener('click', () => {
        modalTitle.textContent = "Neues Event erstellen";
        form.reset();
        renderModalTagOptions([]);
        modal.classList.add('active');
    });

    btnEdit?.addEventListener('click', () => {
        if (!activeEventId) return;
        const event = appData.events.find(e => e.id === activeEventId);
        if (!event) return;

        modalTitle.textContent = "Event bearbeiten";
        document.getElementById('eventTitleInput').value = event.title;
        document.getElementById('eventDateInput').value = event.date;
        document.getElementById('eventLocationInput').value = event.location;
        document.getElementById('eventDescriptionInput').value = event.description;
        document.getElementById('eventMaxParticipantsInput').value = event.maxParticipants;

        renderModalTagOptions(event.tags || []);
        modal.classList.add('active');
    });

    btnDelete?.addEventListener('click', () => {
        if (!activeEventId) return;
        if (confirm("Event wirklich löschen?")) {
            const index = appData.events.findIndex(e => e.id === activeEventId);
            if (index !== -1) {
                appData.events.splice(index, 1);
                renderEventList(appData.events);
                document.getElementById('activeEventTitle').textContent = "Wähle ein Event";
                // cleanupUnusedTags() wurde hier bewusst entfernt
            }
        }
    });

    form?.addEventListener('submit', (e) => {
        e.preventDefault();
        const selectedTags = Array.from(document.querySelectorAll('#modalTagSelection input:checked')).map(cb => cb.value);

        let targetId;
        if (modalTitle.textContent === "Event bearbeiten") {
            const event = appData.events.find(e => e.id === activeEventId);
            event.title = document.getElementById('eventTitleInput').value;
            event.date = document.getElementById('eventDateInput').value;
            event.location = document.getElementById('eventLocationInput').value;
            event.description = document.getElementById('eventDescriptionInput').value;
            event.maxParticipants = parseInt(document.getElementById('eventMaxParticipantsInput').value) || 0;
            event.tags = selectedTags;
            targetId = activeEventId;
        } else {
            const newEvent = {
                id: Date.now(),
                title: document.getElementById('eventTitleInput').value,
                date: document.getElementById('eventDateInput').value,
                location: document.getElementById('eventLocationInput').value,
                description: document.getElementById('eventDescriptionInput').value,
                maxParticipants: parseInt(document.getElementById('eventMaxParticipantsInput').value) || 0,
                status: 'planned',
                tags: selectedTags
            };
            appData.events.push(newEvent);
            targetId = newEvent.id;
        }

        renderEventList(appData.events);
        showEventDetails(targetId);
        closeModal();
    });

    function renderModalTagOptions(selectedTags = []) {
        const container = document.getElementById('modalTagSelection');
        if (!container) return;
        container.innerHTML = appData.globalTags.map(tag => `
            <label class="tag-checkbox">
                <input type="checkbox" value="${tag.name}" ${selectedTags.includes(tag.name) ? 'checked' : ''}>
                <span>${tag.name}</span>
            </label>
        `).join('');
    }
}