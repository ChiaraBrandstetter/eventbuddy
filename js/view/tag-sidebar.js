export class TagSidebar extends HTMLElement {
    constructor() {
        super();
        this.model = null;

        this._onTagsChanged = this._onTagsChanged.bind(this);
    }

    connectedCallback() {
        this.innerHTML = `
      <aside class="tag-sidebar">
        <header class="tag-sidebar__header">
          <h3>Tags</h3>
        </header>

        <section class="tag-sidebar__create">
          <form id="createTagForm" class="tag-form">
            <input type="text" id="tagNameInput" placeholder="Neuer Tag..." required />
            <input type="color" id="tagColorInput" value="#777777" />
            <button type="submit" class="btn-primary">+</button>
          </form>
        </section>

        <section class="tag-sidebar__list" id="tagList"></section>
      </aside>
    `;

        this.querySelector("#createTagForm")?.addEventListener("submit", (e) => {
            e.preventDefault();

            const name = this.querySelector("#tagNameInput").value.trim().toLowerCase();
            const color = this.querySelector("#tagColorInput").value;

            if (!name) return;

            this.dispatchEvent(new CustomEvent("create-tag", {
                detail: { name, color },
                bubbles: true
            }));

            this.querySelector("#createTagForm").reset();
        });
    }

    setModel(model) {
        if (this.model) {
            this.model.removeEventListener("tags-changed", this._onTagsChanged);
        }

        this.model = model;
        this.model.addEventListener("tags-changed", this._onTagsChanged);
        this.render(this.model.tags?.tags ?? []);
    }

    _onTagsChanged(e) {
        this.render(e.detail.tags ?? []);
    }

    render(tags) {
        const list = this.querySelector("#tagList");
        if (!list) return;

        if (!tags?.length) {
            list.innerHTML = `<p class="muted">Noch keine Tags.</p>`;
            return;
        }

        list.innerHTML = tags
            .slice()
            .sort((a, b) => a.name.localeCompare(b.name))
            .map(tag => `
        <div class="tag-row">
          <span class="tag-badge" style="background:${tag.color}">${tag.name}</span>
          <button class="btn-icon-ghost" data-name="${tag.name}" title="Löschen">🗑️</button>
        </div>
      `)
            .join("");

        list.querySelectorAll("button[data-name]").forEach(btn => {
            btn.addEventListener("click", () => {
                const name = btn.dataset.name;
                this.dispatchEvent(new CustomEvent("delete-tag", {
                    detail: { name },
                    bubbles: true
                }));
            });
        });
    }
}

customElements.define("tag-sidebar", TagSidebar);
