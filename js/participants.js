import { appData, renderParticipants } from './script.js';
import { activeEventId, showEventDetails } from './events.js';

export function initParticipants() {
    const modal = document.getElementById('participantModal');
    const form = document.getElementById('inviteParticipantForm');
    const btnInvite = document.getElementById('btnAddParticipant');
    const btnClose = document.getElementById('btnClosePartModal');
    const btnCancel = document.getElementById('btnCancelPart');

    btnInvite?.addEventListener('click', () => {
        if (!activeEventId) {
            alert("Bitte wähle erst ein Event aus!");
            return;
        }

        const event = appData.events.find(e => e.id === activeEventId);
        const acceptedCount = appData.participants.filter(
            p => p.eventId === activeEventId && p.status === 'accepted'
        ).length;

        if (event.maxParticipants && acceptedCount >= event.maxParticipants) {
            alert(`Dieses Event ist leider schon voll belegt (${event.maxParticipants}/${event.maxParticipants}).`);
            return;
        }

        form.reset();
        modal.classList.add('active');
    });

    const closeModal = () => modal.classList.remove('active');
    btnClose?.addEventListener('click', closeModal);
    btnCancel?.addEventListener('click', closeModal);

    form?.addEventListener('submit', (e) => {
        e.preventDefault();

        const nameValue = document.getElementById('partNameInput').value;
        const emailValue = document.getElementById('partEmailInput').value;

        const newParticipant = {
            id: Date.now(),
            eventId: activeEventId,
            name: nameValue,
            email: emailValue,
            status: 'pending'
        };

        appData.participants.push(newParticipant);

        const currentParticipants = appData.participants.filter(p => p.eventId === activeEventId);
        renderParticipants(currentParticipants);

        showEventDetails(activeEventId);

        closeModal();
    });

    document.getElementById('participantList')?.addEventListener('click', (e) => {
        if (e.target.classList.contains('participant-item__remove')) {
            const participantId = parseInt(e.target.dataset.id);

            if (confirm("Möchtest du diesen Teilnehmer wirklich entfernen?")) {
                const index = appData.participants.findIndex(p => p.id === participantId);
                if (index !== -1) {
                    appData.participants.splice(index, 1);

                    const currentParticipants = appData.participants.filter(p => p.eventId === activeEventId);
                    renderParticipants(currentParticipants);
                    showEventDetails(activeEventId);
                }
            }
        }
    });
}