export class EventDetail extends HTMLElement {
    constructor() {
        super();
        this.model = null;

        this._onCurrentChanged = this._onCurrentChanged.bind(this);
        this._onParticipantsChanged = this._onParticipantsChanged.bind(this);
        this._onTagsChanged = this._onTagsChanged.bind(this);
    }

    connectedCallback() {
        this.innerHTML = `
      <article class="event-detail">
        <header class="event-detail__header">
          <div class="event-detail__header-main">
            <h2 id="activeEventTitle">Wähle ein Event</h2>
            <div id="eventDetailTags" class="event-detail__tags"></div>
          </div>
          <div class="event-detail__actions">
            <button class="btn-icon-ghost" id="btnEditEvent" title="Bearbeiten">✏️</button>
            <button class="btn-icon-ghost" id="btnDeleteEvent" title="Löschen">🗑️</button>
          </div>
        </header>

        <div class="event-detail__info-grid">
          <div class="info-group">
            <label>Ort</label>
            <p id="eventLocation">-</p>
          </div>
          <div class="info-group">
            <label>Status</label>
            <p id="eventStatus">-</p>
          </div>
          <div class="info-group">
            <label>Kapazität</label>
            <p id="eventCapacity">-</p>
          </div>
          <div class="info-group info-group--full">
            <label>Beschreibung</label>
            <p id="eventDescription">Bitte wählen Sie ein Event aus der Liste aus.</p>
          </div>
        </div>

        <section class="participants-section">
          <header class="participants-header">
            <h3>
              Teilnehmer
              <span id="capacityInfo" class="capacity-info"></span>
            </h3>
            <button class="btn-primary" id="btnAddParticipant">Einladen</button>
          </header>

          <ul class="participant-list" id="participantList"></ul>
        </section>
      </article>
    `;

        this.querySelector("#btnEditEvent")?.addEventListener("click", () => {
            if (!this.model?.events?.getCurrentEvent()) return;
            this.dispatchEvent(new CustomEvent("edit-event-request", { bubbles: true }));
        });

        this.querySelector("#btnDeleteEvent")?.addEventListener("click", () => {
            if (!this.model?.events?.getCurrentEvent()) return;
            this.dispatchEvent(new CustomEvent("delete-event-request", { bubbles: true }));
        });

        this.querySelector("#btnAddParticipant")?.addEventListener("click", () => {
            if (!this.model?.events?.getCurrentEvent()) return;
            this.dispatchEvent(new CustomEvent("invite-participant-request", { bubbles: true }));
        });

        this.addEventListener("click", (e) => {
            const btn = e.target.closest(".btn-edit-participant");
            if (!btn) return;

            const ev = this.model?.events?.getCurrentEvent();
            if (!ev) return;

            const personId = Number(btn.dataset.personId);
            this.dispatchEvent(new CustomEvent("edit-participant-request", {
                bubbles: true,
                detail: { eventId: ev.id, personId }
            }));
        });
    }

    setModel(model) {
        if (this.model) {
            this.model.removeEventListener("current-event-changed", this._onCurrentChanged);
            this.model.removeEventListener("participants-changed", this._onParticipantsChanged);
            this.model.removeEventListener("tags-changed", this._onTagsChanged);
        }

        this.model = model;

        this.model.addEventListener("current-event-changed", this._onCurrentChanged);
        this.model.addEventListener("participants-changed", this._onParticipantsChanged);
        this.model.addEventListener("tags-changed", this._onTagsChanged);

        this.render(this.model.events.getCurrentEvent());
        this.renderParticipants();
    }

    _onCurrentChanged(e) {
        this.render(e.detail.event);
        this.renderParticipants();
    }

    _onParticipantsChanged(e) {
        const current = this.model?.events?.currentEventId ?? null;
        if (!current) return;

        if (!e?.detail?.eventId || e.detail.eventId === current) {
            this.renderParticipants();
        }
    }

    _onTagsChanged() {
        this.render(this.model?.events?.getCurrentEvent?.());
    }

    render(ev) {
        this.querySelector("#activeEventTitle").textContent = ev?.title ?? "Wähle ein Event";
        this.querySelector("#eventLocation").textContent = ev?.location ?? "-";
        this.querySelector("#eventStatus").textContent = ev?.status ?? "-";
        this.querySelector("#eventCapacity").textContent =
            (ev?.maxParticipants ?? ev?.maxParticipants === 0) ? String(ev.maxParticipants) : "-";
        this.querySelector("#eventDescription").textContent =
            ev?.description ?? "Bitte wählen Sie ein Event aus der Liste aus.";

        const tagWrap = this.querySelector("#eventDetailTags");
        const tags = (ev?.tags ?? []);
        const colorMap = new Map((this.model?.tags?.tags ?? []).map(t => [t.name.toLowerCase(), t.color]));

        tagWrap.innerHTML = tags.map(name => {
            const key = String(name).toLowerCase();
            const color = colorMap.get(key) ?? "#999999";
            return `<span class="tag-badge" style="background:${color}">${name}</span>`;
        }).join("");

    }

    renderParticipants() {
        const ul = this.querySelector("#participantList");
        const capEl = this.querySelector("#capacityInfo");
        const btn = this.querySelector("#btnAddParticipant");

        if (!ul || !capEl || !btn || !this.model) return;

        const ev = this.model.events.getCurrentEvent();

        if (!ev) {
            ul.innerHTML = "";
            capEl.textContent = "";
            capEl.style.color = "";
            capEl.style.fontWeight = "";
            btn.disabled = true;
            btn.title = "";
            return;
        }

        const max = Number(ev.maxParticipants ?? 0);
        const cap = this.model.participants.getCapacityInfo(ev.id, max);

        const isUnlimited = cap.remaining === Infinity; // max==0
        const isFull = !isUnlimited && cap.current >= cap.max;

        capEl.textContent = isUnlimited ? `${cap.current}/∞` : `${cap.current}/${cap.max}`;
        capEl.style.fontWeight = "700";
        capEl.style.color = (!isUnlimited && cap.current > cap.max) ? "#b00020" : "";

        btn.disabled = isFull;
        btn.title = isFull ? "Kapazität erreicht – keine weiteren Teilnehmer möglich." : "Teilnehmer einladen";

        const participants = this.model.participants.getParticipantsForEvent(ev.id);

        if (participants.length === 0) {
            ul.innerHTML = `
      <li class="participant-item">
        <span class="participant-item__name">Noch keine Teilnehmer eingeladen</span>
      </li>`;
            return;
        }

        ul.innerHTML = participants.map(p => {
            const initials = (p.name ?? "")
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map(x => x[0]?.toUpperCase())
                .join("") || "?";

            return `
          <li class="participant-item">
            <div class="participant-avatar">${initials}</div>
        
            <div class="participant-item__details">
              <span class="participant-item__name">${p.name}</span>
              <span class="participant-item__email">${p.email}</span>
            </div>
        
            <div class="participant-actions">
               <span class="status-chip status-chip--${p.status}"> ${p.status}</span>
                
               <button class="btn-icon-ghost btn-edit-participant"
                          data-person-id="${p.id}"
                          title="Teilnehmer bearbeiten"> ✏️
               </button>
            </div>
          </li>
        `;
        }).join("");
    }
}

customElements.define("event-detail", EventDetail);
