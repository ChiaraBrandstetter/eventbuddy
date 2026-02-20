import { EventModel } from "./EventModel.js";
import { TagModel } from "./TagModel.js";
import { ParticipantModel } from "./ParticipantModel.js";

export class RootModel extends EventTarget {
    constructor() {
        super();
        this.events = new EventModel();
        this.tags = new TagModel();
        this.participants = new ParticipantModel();
        this.events.setParticipantLinksProvider(() => this.participants.links);

        const forward = (e) => {
            this.dispatchEvent(new CustomEvent(e.type, {
                detail: e.detail,
                bubbles: true
            }));
        };

        this.events.addEventListener("events-changed", forward);
        this.events.addEventListener("current-event-changed", forward);

        this.tags.addEventListener("tags-changed", forward);

        this.participants.addEventListener("people-changed", forward);
        this.participants.addEventListener("participants-changed", forward);
    }

    async init() {
        const res = await fetch("data.json");
        if (!res.ok) {
            throw new Error(`data.json konnte nicht geladen werden (${res.status})`);
        }
        const data = await res.json();
        this.load(data);
    }

    load(data) {
        this.events.setEvents(data.events);
        this.tags.setTags(data.globalTags);

        const peopleMap = new Map();
        const links = [];

        for (const p of (data.participants ?? [])) {
            if (!peopleMap.has(p.id)) {
                peopleMap.set(p.id, { id: p.id, name: p.name, email: p.email });
            }
            links.push({ eventId: p.eventId, personId: p.id, status: p.status ?? "pending" });
        }

        this.participants.setPeople([...peopleMap.values()]);
        this.participants.setLinks(links);

        const first = this.events.getFilteredEvents()[0];
        if (first) this.events.setCurrentEvent(first.id);
    }
}
