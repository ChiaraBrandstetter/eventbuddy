export class ParticipantModal extends HTMLElement {
    constructor() {
        super();
        this.model = null;
    }

    connectedCallback() {
        this.innerHTML = `
      <div class="modal-overlay" id="participantModal">
        <div class="modal-content">
        <h2 id="participantModalTitle">Teilnehmer einladen</h2>

          <div class="modal-body">
            <form id="inviteParticipantForm">
              <div class="form-group">
                <label for="partNameInput">Name</label>
                <input type="text" id="partNameInput" required>
              </div>
              <div class="form-group">
                <label for="partEmailInput">E-Mail</label>
                <input type="email" id="partEmailInput" required>
              </div>
              <div class="participant-danger-actions">
                <button type="button" class="btn-danger" id="btnUninviteParticipant" style="display:none;">
                  Teilnehmer ausladen
                </button>
            
                <button type="button" class="btn-danger-outline" id="btnRemoveParticipant" style="display:none;">
                  Teilnehmer ganz aus der Liste entfernen
                </button>
              </div>
            </form>
          </div>

          <footer class="modal-footer">
            <button type="button" class="btn-secondary" id="btnCancelPart">Abbrechen</button>
            <button id="btnSubmitParticipant" type="submit" form="inviteParticipantForm" class="btn-primary">Einladen</button>
          </footer>
      </div>
    `;

        this.querySelector("#btnCancelPart").addEventListener("click", () => this.close());

        this.querySelector("#inviteParticipantForm").addEventListener("submit", (e) => {
            e.preventDefault();

            const payload = {
                name: this.querySelector("#partNameInput").value.trim(),
                email: this.querySelector("#partEmailInput").value.trim(),
            };

            if (this.mode === "edit") {
                this.dispatchEvent(new CustomEvent("update-participant", {
                    bubbles: true,
                    detail: { personId: this.personId, payload }
                }));
            } else {
                this.dispatchEvent(new CustomEvent("invite-participant", {
                    bubbles: true,
                    detail: payload
                }));
            }

            this.close();
        });

        this.querySelector("#btnUninviteParticipant")?.addEventListener("click", () => {
            this.dispatchEvent(new CustomEvent("uninvite-participant", {
                bubbles: true,
                detail: { eventId: this.eventId, personId: this.personId }
            }));
            this.close();
        });

        this.querySelector("#btnRemoveParticipant")?.addEventListener("click", () => {
            const ok = confirm("Teilnehmer wirklich komplett löschen? Er wird aus allen Events entfernt.");
            if (!ok) return;

            this.dispatchEvent(new CustomEvent("remove-participant", {
                bubbles: true,
                detail: { personId: this.personId }
            }));
            this.close();
        });
    }

    setModel(model) {
        this.model = model;
    }

    open() {
        this.mode = "invite";
        this.eventId = null;
        this.personId = null;

        this.querySelector("#participantModalTitle").textContent = "Teilnehmer einladen";
        this.querySelector("#btnSubmitParticipant").textContent = "Einladen";

        this.querySelector("#inviteParticipantForm").reset();
        this.querySelector("#participantModal").classList.add("active");

        this.querySelector("#btnUninviteParticipant").style.display = "none";
        this.querySelector("#btnRemoveParticipant").style.display = "none";
    }

    openEditParticipant({ eventId, personId }) {
        this.mode = "edit";
        this.eventId = eventId;
        this.personId = personId;

        const person = this.model?.participants?.people?.find(p => p.id === personId);
        if (!person) return;

        this.querySelector("#participantModalTitle").textContent = "Teilnehmer bearbeiten";
        this.querySelector("#btnSubmitParticipant").textContent = "Speichern";

        this.querySelector("#partNameInput").value = person.name ?? "";
        this.querySelector("#partEmailInput").value = person.email ?? "";

        this.querySelector("#participantModal").classList.add("active");

        this.querySelector("#btnUninviteParticipant").style.display = "inline-block";
        this.querySelector("#btnRemoveParticipant").style.display = "inline-block";
    }

    close() {
        this.querySelector("#participantModal").classList.remove("active");
    }
}

customElements.define("participant-modal", ParticipantModal);
