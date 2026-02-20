export class AppController {
    constructor(model, ui = {}) {
        this.model = model; // RootModel
        this.ui = ui;       // { eventModal, participantModal }

        this._onTagsChanged = this._onTagsChanged.bind(this);
        this._onPeopleChanged = this._onPeopleChanged.bind(this);
        this._onParticipantsChanged = this._onParticipantsChanged.bind(this);
    }

    init() {
        document.addEventListener("select-event", (e) => {
            this.model.events.setCurrentEvent(e.detail.id);
        });

        document.getElementById("btnCreateEvent")?.addEventListener("click", () => {
            this.ui.eventModal?.open({ mode: "create" });
        });

        document.addEventListener("edit-event-request", () => {
            const ev = this.model.events.getCurrentEvent();
            if (!ev) return;
            this.ui.eventModal?.open({ mode: "edit", event: ev });
        });

        document.addEventListener("delete-event-request", () => {
            const ev = this.model.events.getCurrentEvent();
            if (!ev) return;

            const confirmDelete = confirm(
                `Möchtest du das Event "${ev.title}" wirklich löschen?`
            );

            if (!confirmDelete) return;

            this.model.events.deleteEvent(ev.id);

            this.model.participants.links = this.model.participants.links.filter(
                l => l.eventId !== ev.id
            );

            this.model.participants.dispatchEvent(
                new CustomEvent("participants-changed", { detail: { eventId: ev.id } })
            );
        });

        document.addEventListener("save-event", (e) => {
            const payload = e.detail;

            this.model.events.addEvent(payload);
            const newEv = this.model.events.getCurrentEvent();
            if (!newEv) return;

            const ids = payload.participantIds ?? [];
            const max = Number(newEv.maxParticipants ?? 0);

            for (const pid of ids) {
                this.model.participants.invite(newEv.id, Number(pid), max);
            }
        });

        document.addEventListener("update-event", (e) => {
            const { id, payload } = e.detail;

            const ok = this.model.events.updateEvent(id, payload);
            if (!ok) return alert("Event konnte nicht gespeichert werden.");

            const max = Number(payload.maxParticipants ?? 0);
            const selectedIds = (payload.participantIds ?? []).map(Number);

            const existingLinks = this.model.participants.links.filter(l => l.eventId === id);
            const existingIds = new Set(existingLinks.map(l => l.personId));
            const selectedSet = new Set(selectedIds);

            this.model.participants.links = this.model.participants.links.filter(l => {
                if (l.eventId !== id) return true;

                if (l.status === "declined") return true;

                return selectedSet.has(l.personId);
            });

            for (const pid of selectedIds) {
                if (!existingIds.has(pid)) {
                    this.model.participants.links.push({
                        eventId: id,
                        personId: pid,
                        status: "pending"
                    });
                }
            }

            this.model.participants.dispatchEvent(
                new CustomEvent("participants-changed", { detail: { eventId: id } })
            );
        });

        document.getElementById("searchInput")?.addEventListener("input", (ev) => {
            this.model.events.setSearchQuery(ev.target.value);
        });

        document.getElementById("eventFilter")?.addEventListener("change", (ev) => {
            this.model.events.setFilterValue(ev.target.value);
        });

        this.model.addEventListener("tags-changed", this._onTagsChanged);
        this.model.addEventListener("people-changed", this._onPeopleChanged);
        this.model.addEventListener("participants-changed", this._onParticipantsChanged);


        document.addEventListener("create-tag", (e) => {
            this.model.tags.addTag(e.detail);
        });

        document.addEventListener("delete-tag", (e) => {
            const name = e.detail.name;

            const usedInAnyEvent = this.model.events.events
                .some(ev => (ev.tags ?? []).includes(name));

            if (usedInAnyEvent) {
                alert(`Der Tag "${name}" ist noch einem oder mehreren Events zugeordnet und kann daher nicht gelöscht werden.\n\nEntferne den Tag zuerst aus allen Events.`);
                return;
            }
            if (!confirm(`Möchtest du den Tag "${name}" wirklich löschen?`)) return;

            const res = this.model.tags.deleteTag(name, this.model.events.events);
            if (res?.ok === false) {
                alert(`Der Tag "${name}" konnte nicht gelöscht werden.`);
            }
        });



        document.addEventListener("invite-participant-request", () => {
            const ev = this.model.events.getCurrentEvent();
            if (!ev) return;

            const max = Number(ev.maxParticipants ?? 0);
            const cap = this.model.participants.getCapacityInfo(ev.id, max);
            if (cap.remaining !== Infinity && cap.remaining <= 0) {
                alert(`Kapazität erreicht: ${cap.current}/${cap.max}`);
                return;
            }

            this.ui.participantModal?.open();
        });

        document.addEventListener("invite-participant", (e) => {
            const ev = this.model.events.getCurrentEvent();
            if (!ev) return;

            const person = this.model.participants.createPerson(e.detail);
            const max = Number(ev.maxParticipants ?? 0);

            const res = this.model.participants.invite(ev.id, person.id, max);
            if (res.ok === false && res.reason === "full") {
                alert("Kapazität erreicht – keine weiteren Teilnehmer möglich.");
            }
        });

        document.addEventListener("edit-participant-request", (e) => {
            const { eventId, personId } = e.detail;
            this.ui.participantModal?.openEditParticipant({ eventId, personId });
        });

        document.addEventListener("update-participant", (e) => {
            const { personId, payload } = e.detail;
            this.model.participants.updatePerson(personId, payload);

            this.model.participants.dispatchEvent(new CustomEvent("participants-changed"));
        });

        document.addEventListener("uninvite-participant", (e) => {
            const { eventId, personId } = e.detail;

            this.model.participants.links =
                this.model.participants.links.filter(
                    l => !(l.eventId === eventId && l.personId === personId)
                );

            this.model.participants.dispatchEvent(
                new CustomEvent("participants-changed", { detail: { eventId } })
            );
        });

        document.addEventListener("remove-participant", (e) => {
            const { personId } = e.detail;
            this.model.participants.removePerson(personId);
        });
    }

    _onTagsChanged(e) {
        const tags = e.detail.tags ?? [];
        const group = document.getElementById("filterTagGroup");
        if (!group) return;

        group.innerHTML = tags
            .slice()
            .sort((a, b) => a.name.localeCompare(b.name))
            .map(t => `<option value="tag:${t.name}">${t.name}</option>`)
            .join("");
    }

    _onPeopleChanged(e) {
        const people = e.detail?.people ?? [];
        const group = document.getElementById("filterParticipantGroup");
        if (!group) return;

        group.innerHTML = people
            .slice()
            .sort((a, b) => (a.name ?? "").localeCompare(b.name ?? ""))
            .map(p => `<option value="participant:${p.id}">${p.name}</option>`)
            .join("");

        const select = document.getElementById("eventFilter");
        const current = this.model.events.filterValue ?? "all";

        if (current.startsWith("participant:")) {
            const pid = Number(current.slice("participant:".length));
            const stillExists = people.some(p => p.id === pid);

            if (!stillExists) {
                this.model.events.setFilterValue("all");
                if (select) select.value = "all";
            }
        }
    }

    _onParticipantsChanged() {
        const current = this.model.events.filterValue ?? "all";
        if (current.startsWith("participant:")) {
            this.model.events.refresh?.();
        }
    }

}
