export class ParticipantModel extends EventTarget {
    constructor() {
        super();
        this.people = [];
        this.links = []; // { eventId, personId, status }
    }

    setPeople(people) {
        this.people = people ?? [];
        this._emitPeople();
    }

    setLinks(links) {
        this.links = links ?? [];
        this._emitParticipants();
    }

    createPerson({ name, email }) {
        const clean = email.toLowerCase();
        let person = this.people.find(p => p.email === clean);

        if (!person) {
            person = { id: Date.now(), name, email: clean };
            this.people.push(person);
            this._emitPeople();
        }

        return person;
    }

    invite(eventId, personId, max) {
        const current = this.links.filter(l => l.eventId === eventId && l.status !== "declined").length;
        if (max && current >= max) return { ok: false, reason: "full" };

        if (!this.links.some(l => l.eventId === eventId && l.personId === personId)) {
            this.links.push({ eventId, personId, status: "pending" });
            this._emitParticipants(eventId);
        }
        return { ok: true };
    }

    remove(eventId, personId) {
        this.links = this.links.filter(
            l => !(l.eventId === eventId && l.personId === personId)
        );
        this._emitParticipants(eventId);
    }

    removePerson(personId) {
        this.people = this.people.filter(p => p.id !== personId);
        this.links  = this.links.filter(l => l.personId !== personId);

        this._emitPeople();
        this._emitParticipants();
    }

    getParticipantsForEvent(eventId) {
        return this.links
            .filter(l => l.eventId === eventId)
            .map(l => ({
                ...l,
                ...this.people.find(p => p.id === l.personId)
            }));
    }

    getParticipantIds(eventId) {
        return this.links.filter(l => l.eventId === eventId).map(l => l.personId);
    }

    getCapacityInfo(eventId, max) {
        const current = this.links
            .filter(l => l.eventId === eventId && l.status !== "declined")
            .length;

        return { current, max, remaining: max ? max - current : Infinity };
    }

    _emitPeople() {
        this.dispatchEvent(new CustomEvent("people-changed", { detail: { people: this.people } }));
    }

    _emitParticipants(eventId) {
        const detail = (eventId !== undefined) ? { eventId } : {};
        this.dispatchEvent(new CustomEvent("participants-changed", { detail }));
    }

    updatePerson(personId, payload) {
        const p = this.people.find(x => x.id === personId);
        if (!p) return false;

        p.name = payload.name ?? p.name;
        p.email = payload.email ?? p.email;

        return true;
    }
}
