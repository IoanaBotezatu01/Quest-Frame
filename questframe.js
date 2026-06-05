(function (global) {
  "use strict";

  const DEFAULT_THEME = {
    rootClass: "qf-app",
    sceneClass: "qf-scene",
    titleClass: "qf-title",
    textClass: "qf-text",
    choicesClass: "qf-choices",
    choiceClass: "qf-choice",
    panelClass: "qf-panel",
    statClass: "qf-stat",
    hiddenChoiceClass: "qf-choice--hidden"
  };

  function isObject(value) {
    return value !== null && typeof value === "object";
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function interpolate(template, state) {
    return String(template).replace(/\{\{\s*([\w.]+)\s*\}\}/g, function (_, path) {
      const value = path.split(".").reduce((obj, key) => obj && obj[key], state);
      return escapeHtml(value ?? "");
    });
  }

  function createReactiveState(initialState, onChange) {
    const seen = new WeakMap();

    function wrap(target) {
      if (!isObject(target)) return target;
      if (seen.has(target)) return seen.get(target);

      const proxy = new Proxy(target, {
        get(obj, key) {
          const value = obj[key];
          return isObject(value) ? wrap(value) : value;
        },
        set(obj, key, value) {
          obj[key] = value;
          onChange();
          return true;
        },
        deleteProperty(obj, key) {
          delete obj[key];
          onChange();
          return true;
        }
      });

      seen.set(target, proxy);
      return proxy;
    }

    return wrap(initialState);
  }

  class QuestFrameApp {
    constructor(config) {
      if (!config || !config.scenes) {
        throw new Error("QuestFrame.createStory requires a config object with a scenes property.");
      }

      this.config = config;
      this.scenes = config.scenes;
      this.startScene = config.startScene || Object.keys(config.scenes)[0];
      this.currentSceneId = this.startScene;
      this.history = [];
      this.plugins = [];
      this.container = null;
      this.theme = Object.assign({}, DEFAULT_THEME, config.theme || {});
      this.saveKey = config.saveKey || "questframe-save";
      this.renderScheduled = false;

      this.state = createReactiveState(clone(config.state || {}), () => this.scheduleRender());

      if (Array.isArray(config.plugins)) {
        config.plugins.forEach((plugin) => this.use(plugin));
      }
    }

    mount(selectorOrElement) {
      this.container = typeof selectorOrElement === "string"
        ? document.querySelector(selectorOrElement)
        : selectorOrElement;

      if (!this.container) {
        throw new Error("QuestFrame could not find the mount element.");
      }

      this.container.classList.add(this.theme.rootClass);
      this.emit("mount", { app: this });
      this.render();
      return this;
    }

    use(plugin) {
      if (!plugin) return this;

      if (typeof plugin === "function") {
        plugin(this);
      } else if (typeof plugin.install === "function") {
        plugin.install(this);
      }

      this.plugins.push(plugin);
      return this;
    }

    emit(eventName, payload) {
      this.plugins.forEach((plugin) => {
        if (plugin && typeof plugin[eventName] === "function") {
          plugin[eventName](payload);
        }
      });

      const hookName = "on" + eventName.charAt(0).toUpperCase() + eventName.slice(1);
      if (typeof this.config[hookName] === "function") {
        this.config[hookName](payload);
      }
    }

    getScene(id = this.currentSceneId) {
      const scene = this.scenes[id];
      if (!scene) {
        throw new Error(`Scene "${id}" does not exist.`);
      }
      return typeof scene === "function" ? scene(this.state) : scene;
    }

    goTo(sceneId) {
      if (!this.scenes[sceneId]) {
        throw new Error(`Cannot go to unknown scene "${sceneId}".`);
      }

      this.history.push(this.currentSceneId);
      this.currentSceneId = sceneId;
      this.emit("navigate", { app: this, sceneId });
      this.render();
    }

    back() {
      if (this.history.length === 0) return;
      this.currentSceneId = this.history.pop();
      this.emit("navigate", { app: this, sceneId: this.currentSceneId });
      this.render();
    }

    restart() {
      Object.keys(this.state).forEach((key) => delete this.state[key]);
      Object.assign(this.state, clone(this.config.state || {}));
      this.currentSceneId = this.startScene;
      this.history = [];
      localStorage.removeItem(this.saveKey);
      this.emit("restart", { app: this });
      this.render();
    }

    save() {
      const data = {
        currentSceneId: this.currentSceneId,
        history: this.history,
        state: clone(this.state)
      };

      localStorage.setItem(this.saveKey, JSON.stringify(data));
      this.emit("save", { app: this, data });
    }

    load() {
      const raw = localStorage.getItem(this.saveKey);
      if (!raw) return false;

      const data = JSON.parse(raw);

      Object.keys(this.state).forEach((key) => delete this.state[key]);
      Object.assign(this.state, data.state || {});

      this.currentSceneId = data.currentSceneId || this.startScene;
      this.history = data.history || [];
      this.emit("load", { app: this, data });
      this.render();
      return true;
    }

    scheduleRender() {
      if (this.renderScheduled) return;
      this.renderScheduled = true;

      requestAnimationFrame(() => {
        this.renderScheduled = false;
        this.render();
      });
    }

    getVisibleChoices(scene) {
      return (scene.choices || []).filter((choice) => {
        if (typeof choice.condition !== "function") return true;
        return Boolean(choice.condition(this.state, this));
      });
    }

    choose(index) {
      const scene = this.getScene();
      const choices = this.getVisibleChoices(scene);
      const choice = choices[index];

      if (!choice) return;

      if (typeof choice.effect === "function") {
        choice.effect(this.state, this);
      }

      this.emit("choice", { app: this, choice, scene });

      if (typeof choice.action === "function") {
        choice.action(this.state, this);
      }

      if (choice.goTo) {
        this.goTo(choice.goTo);
      } else {
        this.render();
      }
    }

    renderStats() {
      const stats = this.config.stats || [];
      if (!stats.length) return "";

      return `
        <aside class="${this.theme.panelClass}">
          ${stats.map((stat) => {
            const label = typeof stat === "string" ? stat : stat.label;
            const key = typeof stat === "string" ? stat : stat.key;
            const value = key.split(".").reduce((obj, part) => obj && obj[part], this.state);

            return `
              <div class="${this.theme.statClass}">
                <span>${escapeHtml(label)}</span>
                <strong>${escapeHtml(value ?? "")}</strong>
              </div>
            `;
          }).join("")}
        </aside>
      `;
    }

    renderInventory() {
      const inventory = this.state.inventory;
      if (!Array.isArray(inventory)) return "";

      return `
        <aside class="${this.theme.panelClass}">
          <h3>Inventory</h3>
          ${
            inventory.length
              ? `<ul>${inventory.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`
              : `<p class="qf-muted">No items yet.</p>`
          }
        </aside>
      `;
    }

    render() {
      if (!this.container) return;

      const scene = this.getScene();
      const choices = this.getVisibleChoices(scene);

      const sceneHtml = `
        <section class="${this.theme.sceneClass}" data-scene="${escapeHtml(this.currentSceneId)}">
          <div class="qf-topbar">
            <button data-qf-back ${this.history.length ? "" : "disabled"}>Back</button>
            <button data-qf-save>Save</button>
            <button data-qf-load>Load</button>
            <button data-qf-restart>Restart</button>
          </div>

          <div class="qf-layout">
            <main class="qf-card">
              <p class="qf-kicker">${escapeHtml(scene.kicker || "Interactive story")}</p>
              <h1 class="${this.theme.titleClass}">${interpolate(scene.title || "", this.state)}</h1>
              <div class="${this.theme.textClass}">
                ${Array.isArray(scene.text)
                  ? scene.text.map((line) => `<p>${interpolate(line, this.state)}</p>`).join("")
                  : `<p>${interpolate(scene.text || "", this.state)}</p>`
                }
              </div>

              <div class="${this.theme.choicesClass}">
                ${choices.map((choice, index) => `
                  <button class="${this.theme.choiceClass}" data-qf-choice="${index}">
                    ${escapeHtml(choice.text)}
                  </button>
                `).join("")}
              </div>
            </main>

            <div class="qf-sidebar">
              ${this.renderStats()}
              ${this.renderInventory()}
            </div>
          </div>
        </section>
      `;

      this.container.innerHTML = sceneHtml;
      this.bindEvents();
      this.emit("render", { app: this, scene });
    }

    bindEvents() {
      this.container.querySelectorAll("[data-qf-choice]").forEach((button) => {
        button.addEventListener("click", () => {
          this.choose(Number(button.dataset.qfChoice));
        });
      });

      this.container.querySelector("[data-qf-back]")?.addEventListener("click", () => this.back());
      this.container.querySelector("[data-qf-save]")?.addEventListener("click", () => this.save());
      this.container.querySelector("[data-qf-load]")?.addEventListener("click", () => this.load());
      this.container.querySelector("[data-qf-restart]")?.addEventListener("click", () => this.restart());
    }
  }

  const AchievementsPlugin = {
    install(app) {
      app.achievements = new Set();
      app.unlock = function (name) {
        if (app.achievements.has(name)) return;
        app.achievements.add(name);
        alert(`Achievement unlocked: ${name}`);
      };
    }
  };

  global.QuestFrame = {
    createStory(config) {
      return new QuestFrameApp(config);
    },
    plugins: {
      achievements: AchievementsPlugin
    },
    escapeHtml
  };
})(window);
