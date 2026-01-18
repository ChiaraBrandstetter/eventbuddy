import { initEvents, renderEventList } from './events.js';
import { initTags } from './tags.js';
import { initButtons } from './buttons.js';
import { initParticipants } from './participants.js';

export let appData = null;

async function initApp() {
    try {
        const response = await fetch('./data.json');
        if (!response.ok) throw new Error("JSON konnte nicht geladen werden");

        appData = await response.json();

        initEvents();
        initTags();
        initButtons();
        initParticipants();

        renderEventList(appData.events);

    } catch (error) {
        console.error("Kritischer Fehler beim App-Start:", error);
    }
}

export function renderParticipants(participants) {
    const container = document.getElementById('participantList');
    if (!container) return;

    if (participants.length === 0) {
        container.innerHTML = '<p class="text-muted">Noch keine Teilnehmer angemeldet.</p>';
        return;
    }

    container.innerHTML = participants.map(p => {
        const initials = p.name ? p.name.split(' ').map(n => n[0]).join('') : '?';

        let statusLabel = 'Eingeladen';
        let statusClass = 'status-chip--pending';

        if (p.status === 'accepted') {
            statusLabel = 'Zugesagt';
            statusClass = 'status-chip--accepted';
        } else if (p.status === 'declined') {
            statusLabel = 'Abgesagt';
            statusClass = 'status-chip--declined';
        } else if (p.status === 'maybe') {
            statusLabel = 'Vielleicht';
            statusClass = 'status-chip--maybe';
        }

        return `
            <li class="participant-item">
                <div class="participant-avatar">${initials}</div>
                <div class="participant-item__details">
                    <span class="participant-item__name">${p.name}</span>
                    <span class="participant-item__email">${p.email}</span>
                </div>
                <span class="status-chip ${statusClass}">${statusLabel}</span>
                <button class="participant-item__remove" data-id="${p.id}" title="Löschen">&times;</button>
            </li>
        `;
    }).join('');
}

document.addEventListener('DOMContentLoaded', initApp);