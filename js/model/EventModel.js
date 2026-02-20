export class EventModel extends EventTarget {
    constructor() {
        super();
        this.events = [];
        this.currentEventId = null;
        this.searchQuery = "";
        this.filterValue = "all";
        this.participantLinksProvider = () => [];
    }

    setParticipantLinksProvider(fn) {
        this.participantLinksProvider = (typeof fn === "function") ? fn : () => [];
    }

    refresh() {
        this._emitEventsChanged();
    }

    setEvents(events) {
        this.events = events ?? [];
        this._emitEventsChanged();
    }

    getCurrentEvent() {
        return this.events.find(e => e.id === this.currentEventId) ?? null;
    }

    setCurrentEvent(id) {
        this.currentEventId = id;
        this.dispatchEvent(
            new CustomEvent("current-event-changed", { detail: { event: this.getCurrentEvent() } })
        );
    }

    _computedStatus(ev) {
        if (ev?.status === "planned" || ev?.status === "past") return ev.status;
        const d = new Date(ev?.date);
        return d < new Date() ? "past" : "planned";
    }

    setSearchQuery(q) {
        this.searchQuery = (q ?? "").trim().toLowerCase();
        this._emitEventsChanged();
    }

    setFilterValue(value) {
        this.filterValue = value ?? "all";
        this._emitEventsChanged();
    }

    getFilteredEvents() {
        let list = [...this.events];

        if (this.filterValue === "planned" || this.filterValue === "past") {
            list = list.filter(ev => this._computedStatus(ev) === this.filterValue);
        } else if (this.filterValue.startsWith("tag:")) {
            const tag = this.filterValue.slice(4);
            list = list.filter(ev => (ev.tags ?? []).includes(tag));
        } else if (this.filterValue.startsWith("participant:")) {
            const pid = Number(this.filterValue.slice("participant:".length));
            const links = this.participantLinksProvider?.() ?? [];

            list = list.filter(ev =>
                links.some(l =>
                    l.eventId === ev.id &&
                    l.personId === pid &&
                    l.status !== "declined"
                )
            );
        }

        if (this.searchQuery) {
            list = list.filter(ev =>
                [ev.title, ev.location, ev.description]
                    .join(" ")
                    .toLowerCase()
                    .includes(this.searchQuery)
            );
        }

        return list;
    }

    _emitEventsChanged() {
        this.dispatchEvent(
            new CustomEvent("events-changed", { detail: { events: this.getFilteredEvents() } })
        );
    }

    _nextId() {
        return Math.max(0, ...this.events.map(e => e.id ?? 0)) + 1;
    }

    addEvent(payload) {
        const ev = {
            id: this._nextId(),
            title: payload.title,
            date: payload.date,
            location: payload.location,
            description: payload.description,
            maxParticipants: payload.maxParticipants,
            status: payload.status,
            tags: payload.tags ?? []
        };

        this.events.push(ev);
        this.currentEventId = ev.id;
        this._emitEventsChanged();
        this.setCurrentEvent(ev.id);
    }

    updateEvent(id, payload) {
        const idx = this.events.findIndex(e => e.id === id);
        if (idx === -1) return false;

        this.events[idx] = { ...this.events[idx], ...payload };
        this._emitEventsChanged();
        this.setCurrentEvent(id);
        return true;
    }

    deleteEvent(id) {
        this.events = this.events.filter(e => e.id !== id);
        this.currentEventId = this.events[0]?.id ?? null;
        this._emitEventsChanged();
        this.setCurrentEvent(this.currentEventId);
    }
}
