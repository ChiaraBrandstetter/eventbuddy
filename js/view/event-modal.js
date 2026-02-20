export class EventModal extends HTMLElement {
    constructor() {
        super();
        this.model = null;

        this.mode = "create";
        this.editId = null;
    }

    connectedCallback() {
        this.innerHTML = `
      <div class="modal-overlay" id="eventModal">
        <div class="modal-content">
          <h2 id="modalTitle">Event erstellen</h2>

          <div class="modal-body">
            <form id="createEventForm">
              <div class="modal-grid">
                <div class="form-group">
                  <label for="eventTitleInput">Titel</label>
                  <input type="text" id="eventTitleInput" required>
                </div>

                <div class="form-group">
                  <label for="eventDateInput">Datum</label>
                  <input type="datetime-local" id="eventDateInput">
                </div>

                <div class="form-group">
                  <label for="eventLocationInput">Ort</label>
                  <input type="text" id="eventLocationInput">
                </div>

                <div class="form-group">
                  <label for="eventMaxParticipantsInput">Max. Teilnehmer</label>
                  <input type="number" id="eventMaxParticipantsInput" min="0">
                </div>

                <div class="form-group info-group--full">
                  <label>Tags auswählen</label>
                  <div id="modalTagSelection" class="tag-selection-grid people-selection"></div>
                </div>

                <div class="form-group info-group--full">
                  <label>Teilnehmer auswählen</label>
                  <div id="modalPeopleSelection" class="tag-selection-grid"></div>
                </div>

                <div class="form-group info-group--full">
                  <label for="eventDescriptionInput">Beschreibung</label>
                  <textarea id="eventDescriptionInput" rows="4"></textarea>
                </div>
              </div>
            </form>
          </div>

          <footer class="modal-footer">
            <button type="button" class="btn-secondary" id="btnCancel">Abbrechen</button>
            <button type="submit" form="createEventForm" class="btn-primary" id="btnSaveEvent">Speichern</button>
          </footer>
        </div>
      </div>
    `;

        this.querySelector("#eventMaxParticipantsInput")?.addEventListener("input", () => {
            this._enforcePeopleLimit();
        });

        this.querySelector("#modalPeopleSelection")?.addEventListener("change", (e) => {
            if (e.target?.matches('input[type="checkbox"]')) {
                this._enforcePeopleLimit();
            }
        });

        this.querySelector("#btnCancel")?.addEventListener("click", () => this.close());

        this.querySelector("#createEventForm")?.addEventListener("submit", (e) => {
            e.preventDefault();

            const selectedTags = Array.from(
                this.querySelectorAll('#modalTagSelection input[type="checkbox"]:checked')
            ).map(cb => cb.value);

            const selectedPeople = Array.from(
                this.querySelectorAll('#modalPeopleSelection input[type="checkbox"]:checked')
            ).map(cb => Number(cb.value));

            const title = this.querySelector("#eventTitleInput").value.trim();
            const dateStr = this.querySelector("#eventDateInput").value;
            const location = this.querySelector("#eventLocationInput").value.trim();
            const maxRaw = this.querySelector("#eventMaxParticipantsInput").value.trim();
            const description = this.querySelector("#eventDescriptionInput").value.trim();

            if (title.length < 3) {
                alert("Bitte gib einen Titel mit mindestens 3 Zeichen ein.");
                return;
            }
            if (!dateStr) {
                alert("Bitte wähle ein Datum aus.");
                return;
            }

            const dateObj = new Date(dateStr);
            if (Number.isNaN(dateObj.getTime())) {
                alert("Bitte gib ein gültiges Datum ein.");
                return;
            }

            let maxParticipants = 0; // 0 = unbegrenzt
            if (maxRaw !== "") {
                maxParticipants = Number(maxRaw);

                if (!Number.isFinite(maxParticipants) || maxParticipants < 0) {
                    alert("Max. Teilnehmer muss eine Zahl größer oder gleich 0 sein.");
                    return;
                }

                maxParticipants = Math.floor(maxParticipants);
            }

            if (maxParticipants > 0 && selectedPeople.length > maxParticipants) {
                alert(`Du hast ${selectedPeople.length} Teilnehmer ausgewählt, aber max. Teilnehmer ist ${maxParticipants}.`);
                return;
            }

            const payload = {
                title,
                date: dateStr,
                location,
                maxParticipants,
                description,
                tags: selectedTags,
                participantIds: selectedPeople,
                status: "planned"
            };

            if (this.mode === "edit" && this.editId != null) {
                this.dispatchEvent(new CustomEvent("update-event", {
                    detail: { id: this.editId, payload },
                    bubbles: true
                }));
            } else {
                this.dispatchEvent(new CustomEvent("save-event", {
                    detail: payload,
                    bubbles: true
                }));
            }

            this.close();
        });

    }

    setModel(model) {
        this.model = model;

        this.model.addEventListener("tags-changed", () => this.renderTagOptions(this._getSelectedTagsFromForm()));
        this.model.addEventListener("people-changed", () => this.renderPeopleOptions(this._getSelectedPeopleFromForm()));

        this.renderTagOptions([]);
        this.renderPeopleOptions([]);
    }

    _getSelectedTagsFromForm() {
        return Array.from(this.querySelectorAll('#modalTagSelection input[type="checkbox"]:checked'))
            .map(cb => cb.value);
    }

    _getSelectedPeopleFromForm() {
        return Array.from(this.querySelectorAll('#modalPeopleSelection input[type="checkbox"]:checked'))
            .map(cb => Number(cb.value));
    }

    _enforcePeopleLimit() {
        const wrap = this.querySelector("#modalPeopleSelection");
        const maxInput = this.querySelector("#eventMaxParticipantsInput");
        if (!wrap || !maxInput) return;

        const max = Number(maxInput.value || 0);

        const checkboxes = Array.from(wrap.querySelectorAll('input[type="checkbox"]'));

        const checked = checkboxes.filter(cb => {
            if (!cb.checked) return false;

            const personId = Number(cb.value);
            const link = this.model.participants.links.find(
                l => l.eventId === this._editingEventId && l.personId === personId
            );

            return link?.status !== "declined";
        });

        if (max <= 0) {
            checkboxes.forEach(cb => {
                cb.disabled = false;
                const label = cb.closest("label");
                if (label) label.style.opacity = "1";
                if (label) label.style.filter = "none";
                if (label) label.style.cursor = "pointer";
            });
            return;
        }

        const limitReached = checked.length >= max;

        checkboxes.forEach(cb => {
            const shouldDisable = limitReached && !cb.checked;
            cb.disabled = shouldDisable;

            const label = cb.closest("label");
            if (!label) return;

            label.style.opacity = shouldDisable ? "0.35" : "1";
            label.style.filter = shouldDisable ? "grayscale(1)" : "none";
            label.style.cursor = shouldDisable ? "not-allowed" : "pointer";
        });
    }

    renderTagOptions(selected = []) {
        const wrap = this.querySelector("#modalTagSelection");
        if (!wrap) return;

        const selectedSet = new Set((selected ?? []).map(t => String(t).toLowerCase()));
        const tags = this.model?.tags?.tags ?? [];

        wrap.innerHTML = tags.map(tag => {
            const checked = selectedSet.has(tag.name.toLowerCase()) ? "checked" : "";
            return `
        <label class="tag-badge" style="background:${tag.color}; cursor:pointer;">
          <input type="checkbox" value="${tag.name}" ${checked} />
          ${tag.name}
        </label>
      `;
        }).join("");
    }

    renderPeopleOptions(selectedIds = []) {
        const wrap = this.querySelector("#modalPeopleSelection");
        if (!wrap) return;

        const selectedSet = new Set((selectedIds ?? []).map(Number));
        const people = this.model?.participants?.people ?? [];

        let canAdd = true;
        let evId = null;

        if (this.mode === "edit" && this.editId != null) {
            evId = this.editId;
            const ev = this.model.events.events.find(e => e.id === this.editId);
            if (ev) {
                const max = Number(ev.maxParticipants ?? 0);
                const cap = this.model.participants.getCapacityInfo(ev.id, max);
                if (cap.remaining !== Infinity && cap.remaining <= 0) canAdd = false;
            }
        }

        const links = this.model?.participants?.links ?? [];

        wrap.innerHTML = people
            .slice()
            .sort((a, b) => (a.name ?? "").localeCompare(b.name ?? ""))
            .map(person => {
                const link = evId
                    ? links.find(l => l.eventId === evId && l.personId === person.id)
                    : null;

                const status = link?.status ?? null;
                const isDeclined = status === "declined";

                const isChecked = !isDeclined && selectedSet.has(person.id);

                const disabled = (isDeclined || (!canAdd && !isChecked)) ? "disabled" : "";

                const opacity = disabled ? 0.5 : 1;
                const bg = isDeclined ? "#9a9a9a" : "#444";
                const extra = isDeclined ? ` <span class="declined-badge">abgesagt</span>` : "";

                return `
        <label class="tag-badge ${isDeclined ? "tag-badge--declined" : ""}"
               style="background:${bg}; cursor:${disabled ? "not-allowed" : "pointer"}; opacity:${opacity}">
          <input type="checkbox" value="${person.id}" ${isChecked ? "checked" : ""} ${disabled} />
          ${person.name}${extra}
        </label>
      `;
            }).join("");
    }

    open({ mode = "create", event = null } = {}) {
        this.mode = mode;
        this.editId = event?.id ?? null;

        this.querySelector("#modalTitle").textContent =
            mode === "edit" ? "Event bearbeiten" : "Event erstellen";

        if (mode === "edit" && event && this.model) {
            this.querySelector("#eventTitleInput").value = event.title ?? "";
            this.querySelector("#eventDateInput").value = (event.date ?? "").slice(0, 16);
            this.querySelector("#eventLocationInput").value = event.location ?? "";
            this.querySelector("#eventMaxParticipantsInput").value = event.maxParticipants ?? "";
            this.querySelector("#eventDescriptionInput").value = event.description ?? "";

            this.renderTagOptions(event.tags ?? []);

            const selectedPeople = this.model.participants.links
                .filter(l => l.eventId === event.id && l.status !== "declined")
                .map(l => l.personId);

            this.renderPeopleOptions(selectedPeople);

        } else {
            this.querySelector("#createEventForm").reset();
            this.renderTagOptions([]);
            this.renderPeopleOptions([]);
        }

        this.querySelector("#eventModal").classList.add("active");
    }

    close() {
        this.querySelector("#eventModal").classList.remove("active");
    }
}

customElements.define("event-modal", EventModal);
