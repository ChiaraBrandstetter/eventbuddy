import { appData, renderParticipants } from './script.js';

export let activeEventId = null;

export function initEvents() {
    console.log("Events Modul bereit");
}

export function renderEventList(events) {
    const listContainer = document.getElementById('eventList');
    if (!listContainer || !events) return;
    listContainer.innerHTML = '';

    events.forEach(event => {
        const li = document.createElement('li');
        li.className = `eventlist__item ${event.id === activeEventId ? 'eventlist__item--active' : ''}`;

        li.innerHTML = `
            <div class="eventlist__meta">
                <span class="eventlist__title">${event.title}</span>
                <span class="eventlist__date">${new Date(event.date).toLocaleDateString('de-DE')}</span>
            </div>
        `;
        li.addEventListener('click', () => showEventDetails(event.id, li));
        listContainer.appendChild(li);
    });
}

export function showEventDetails(eventId, element = null) {
    activeEventId = eventId;
    const event = appData.events.find(e => e.id === eventId);
    if (!event) return;

    if (!element) {
        renderEventList(appData.events);
    } else {
        document.querySelectorAll('.eventlist__item').forEach(item => item.classList.remove('eventlist__item--active'));
        element.classList.add('eventlist__item--active');
    }

    document.getElementById('activeEventTitle').textContent = event.title;
    document.getElementById('eventLocation').textContent = event.location;
    document.getElementById('eventStatus').textContent = event.status === 'planned' ? 'Geplant' : 'Vergangen';
    document.getElementById('eventDescription').textContent = event.description;

    const tagContainer = document.getElementById('eventDetailTags');
    if (tagContainer) {
        tagContainer.innerHTML = (event.tags || []).map(tagName => {
            const tagInfo = appData.globalTags.find(t => t.name === tagName);
            const color = tagInfo ? tagInfo.color : '#ccc';
            return `<span class="tag-pill" style="background-color: ${color}">${tagName}</span>`;
        }).join('');
    }

    const capacitySpan = document.getElementById('eventCapacity');
    const acceptedCount = appData.participants.filter(p => p.eventId === eventId && p.status === 'accepted').length;

    if (event.maxParticipants > 0) {
        capacitySpan.textContent = `${acceptedCount} / ${event.maxParticipants} belegt`;
        capacitySpan.style.color = acceptedCount >= event.maxParticipants ? '#d93025' : 'inherit';
    } else {
        capacitySpan.textContent = `${acceptedCount} (unbegrenzt)`;
    }

    const eventParticipants = appData.participants.filter(p => p.eventId === eventId);
    renderParticipants(eventParticipants);
}