export class EventList extends HTMLElement {
    constructor() {
        super();
        this.model = null;

        this._onEventsChanged = this._onEventsChanged.bind(this);
        this._onCurrentChanged = this._onCurrentChanged.bind(this);
    }

    connectedCallback() {
        this.innerHTML = `
      <div class="event-list">
        <div class="event-list__items" id="eventListWrap"></div>
      </div>
    `;
    }

    setModel(model) {
        if (this.model) {
            this.model.removeEventListener("events-changed", this._onEventsChanged);
            this.model.removeEventListener("current-event-changed", this._onCurrentChanged);
        }

        this.model = model;

        this.model.addEventListener("events-changed", this._onEventsChanged);
        this.model.addEventListener("current-event-changed", this._onCurrentChanged);

        const events = this.model.events.getFilteredEvents();
        this.render(events, this.model.events.currentEventId);
    }

    _onEventsChanged(e) {
        const events = e.detail.events ?? [];
        const activeId = this.model?.events?.currentEventId ?? null;
        this.render(events, activeId);
    }

    _onCurrentChanged(e) {
        const activeId = e.detail?.event?.id ?? null;
        const events = this.model?.events?.getFilteredEvents?.() ?? [];
        this.render(events, activeId);
    }

    render(events = [], activeId = null) {
        const wrap = this.querySelector("#eventListWrap");
        if (!wrap) return;

        if (!events.length) {
            wrap.innerHTML = `
        <div class="event-card event-card--empty">
          <p>Keine Events gefunden.</p>
        </div>
      `;
            return;
        }

        wrap.innerHTML = events.map(ev => {
            const isActive = ev.id === activeId;
            const date = ev.date ? new Date(ev.date) : null;

            const dateStr = date
                ? date.toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" })
                : "-";

            return `
        <button class="event-card ${isActive ? "is-active" : ""}" data-id="${ev.id}">
          <h4 class="event-card__title">${ev.title ?? "Ohne Titel"}</h4>
          <p class="event-card__meta">${dateStr}</p>
        </button>
      `;
        }).join("");

        wrap.querySelectorAll(".event-card").forEach(btn => {
            btn.addEventListener("click", () => {
                const id = Number(btn.dataset.id);
                this.dispatchEvent(new CustomEvent("select-event", { detail: { id }, bubbles: true }));
            });
        });
    }
}

customElements.define("event-list", EventList);
