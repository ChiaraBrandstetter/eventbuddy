import { appData } from './script.js';
import { renderEventList } from './events.js';

export function initTags() {
    renderTagInventory();
    updateFilterDropdown();
    initSearchAndFilter(); // Wichtig für Such- und Filterfunktion

    const btnAdd = document.getElementById('btnAddNewTag');
    const inputName = document.getElementById('newTagInput');
    const inputColor = document.getElementById('tagColorInput');

    // Tag hinzufügen
    btnAdd?.addEventListener('click', () => {
        const name = inputName.value.trim().toLowerCase();
        const color = inputColor.value;
        if (!name) return;

        if (appData.globalTags.find(t => t.name === name)) {
            alert("Dieser Tag existiert bereits.");
            return;
        }

        appData.globalTags.push({ name, color });
        inputName.value = '';
        renderTagInventory();
        updateFilterDropdown();
    });

    // Tag löschen (keine benutzte Tags löschen)
    document.getElementById('tagInventory')?.addEventListener('click', (e) => {
        if (e.target.classList.contains('tag-remove')) {
            const tagName = e.target.dataset.name;

            const isUsed = appData.events.some(event => event.tags && event.tags.includes(tagName));

            if (isUsed) {
                alert(`Der Tag "${tagName}" wird noch verwendet und kann nicht gelöscht werden.`);
                return;
            }

            if (confirm(`Möchtest du den Tag "${tagName}" wirklich löschen?`)) {
                const index = appData.globalTags.findIndex(t => t.name === tagName);
                if (index !== -1) {
                    appData.globalTags.splice(index, 1);
                    renderTagInventory();
                    updateFilterDropdown();
                }
            }
        }
    });
}

// Such- und Filterlogik
function initSearchAndFilter() {
    const searchInput = document.getElementById('searchInput');
    const eventFilter = document.getElementById('eventFilter');

    const filterApp = () => {
        const searchTerm = searchInput.value.toLowerCase();
        const filterValue = eventFilter.value;

        const filtered = appData.events.filter(event => {
            const matchesSearch = event.title.toLowerCase().includes(searchTerm);
            const matchesStatus = filterValue === 'all' ||
                event.status === filterValue ||
                (event.tags && event.tags.includes(filterValue));
            return matchesSearch && matchesStatus;
        });
        renderEventList(filtered);
    };

    searchInput?.addEventListener('input', filterApp);
    eventFilter?.addEventListener('change', filterApp);
}

export function renderTagInventory() {
    const container = document.getElementById('tagInventory');
    if (!container) return;
    container.innerHTML = appData.globalTags.map(tag => `
        <div class="tag-badge" style="background-color: ${tag.color}">
            <span class="tag-badge__name">${tag.name}</span>
            <button class="tag-remove" data-name="${tag.name}">&times;</button>
        </div>
    `).join('');
}

export function updateFilterDropdown() {
    const filterGroup = document.getElementById('filterTagGroup');
    if (!filterGroup) return;
    filterGroup.innerHTML = appData.globalTags.map(tag => `
        <option value="${tag.name}">${tag.name}</option>
    `).join('');
}