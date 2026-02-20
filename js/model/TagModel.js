export class TagModel extends EventTarget {
    constructor() {
        super();
        this.tags = [];
    }

    setTags(tags) {
        this.tags = tags ?? [];
        this._emit();
    }

    addTag(tag) {
        if (this.tags.some(t => t.name === tag.name)) return;
        this.tags.push(tag);
        this._emit();
    }

    deleteTag(name, events = []) {
        const used = events.some(ev => (ev.tags ?? []).includes(name));
        if (used) return { ok: false, reason: "used" };

        this.tags = this.tags.filter(t => t.name !== name);
        this._emit();
        return { ok: true };
    }

    _emit() {
        this.dispatchEvent(new CustomEvent("tags-changed", { detail: { tags: this.tags } }));
    }
}
