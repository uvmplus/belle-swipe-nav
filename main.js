const { Plugin, PluginSettingTab, Setting } = require("obsidian");

const DEFAULT_SETTINGS = {
  threshold: 90,
  invertDirection: false
};

class BelleSwipeNavPlugin extends Plugin {
  async onload() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
    this.addSettingTab(new BelleSwipeNavSettingTab(this.app, this));

    this.accX = 0;
    this.accY = 0;
    this.gestureDir = 0;
    this.lockedUntilIdle = false;
    this.lastWheelTime = 0;
    this.idleTimer = null;
    this.hideTimer = null;
    this.verticalLockUntil = 0;

    this.pillEl = document.body.createDiv({ cls: "belle-swipe-pill" });
    this.register(() => {
      if (this.idleTimer !== null) window.clearTimeout(this.idleTimer);
      if (this.hideTimer !== null) window.clearTimeout(this.hideTimer);
      if (this.pillEl) {
        this.pillEl.remove();
        this.pillEl = null;
      }
    });

    this.registerDomEvent(
      window,
      "wheel",
      (evt) => this.handleWheel(evt),
      { passive: true, capture: true }
    );
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }

  canNavigate(dir) {
    const leaf = this.app.workspace.getMostRecentLeaf();
    const hist = leaf?.history;
    if (!hist) return false;
    if (dir < 0) return Array.isArray(hist.backHistory) && hist.backHistory.length > 0;
    return Array.isArray(hist.forwardHistory) && hist.forwardHistory.length > 0;
  }

  hasHorizontalScroller(target, deltaX) {
    if (!(target instanceof Element)) return false;
    if (target.closest(".excalidraw, .canvas-wrapper, iframe")) return true;

    let el = target;
    while (el && el !== document.body) {
      if (el.classList?.contains("workspace-leaf")) break;
      const ox = getComputedStyle(el).overflowX;
      if ((ox === "auto" || ox === "scroll") && el.scrollWidth > el.clientWidth + 2) {
        if (deltaX < 0 && el.scrollLeft > 1) return true;
        if (deltaX > 0 && el.scrollLeft + el.clientWidth < el.scrollWidth - 2) return true;
      }
      el = el.parentElement;
    }
    return false;
  }

  resetGesture(hidePill = true) {
    this.accX = 0;
    this.accY = 0;
    this.gestureDir = 0;
    if (hidePill && this.pillEl) {
      this.pillEl.classList.remove("is-visible", "is-ready");
      this.pillEl.style.removeProperty("--belle-swipe-shift");
      this.pillEl.style.removeProperty("--belle-swipe-opacity");
    }
  }

  updatePill(dir, progress) {
    if (!this.pillEl) return;
    const clamped = Math.max(0, Math.min(1, progress));
    const isLeft = dir < 0;
    this.pillEl.classList.toggle("is-left", isLeft);
    this.pillEl.classList.toggle("is-right", !isLeft);
    this.pillEl.classList.toggle("is-ready", clamped >= 1);
    this.pillEl.classList.toggle("is-visible", clamped > 0.15);
    this.pillEl.textContent = isLeft ? "← Back" : "Forward →";

    const shift = isLeft ? -44 + 44 * clamped : 44 - 44 * clamped;
    this.pillEl.style.setProperty("--belle-swipe-shift", `${shift.toFixed(1)}px`);
    this.pillEl.style.setProperty(
      "--belle-swipe-opacity",
      clamped > 0.15 ? String(Math.min(1, clamped * 1.15)) : "0"
    );
  }

  handleWheel(evt) {
    if (evt.ctrlKey || evt.metaKey || evt.shiftKey) return;

    const now = performance.now();
    const dt = now - this.lastWheelTime;
    this.lastWheelTime = now;

    if (dt > 180) {
      this.lockedUntilIdle = false;
      this.resetGesture(true);
    }

    if (this.idleTimer !== null) window.clearTimeout(this.idleTimer);
    this.idleTimer = window.setTimeout(() => {
      this.lockedUntilIdle = false;
      this.resetGesture(true);
    }, 180);

    if (this.lockedUntilIdle) return;

    const dx = evt.deltaX;
    const dy = evt.deltaY;

    if (Math.abs(dy) > Math.abs(dx) * 1.1 && Math.abs(dy) > 3) {
      this.verticalLockUntil = now + 220;
      this.resetGesture(true);
      return;
    }

    if (now < this.verticalLockUntil) return;
    if (Math.abs(dx) < 1.5) return;

    const target = evt.target;
    if (!(target instanceof Element) || !target.closest(".workspace-split.mod-root")) return;
    if (this.hasHorizontalScroller(target, dx)) {
      this.resetGesture(true);
      return;
    }

    const signedDx = this.settings.invertDirection ? -dx : dx;
    const dir = signedDx < 0 ? -1 : 1;

    if (!this.canNavigate(dir)) {
      this.resetGesture(true);
      return;
    }

    if (this.gestureDir !== 0 && this.gestureDir !== dir) {
      this.accX = 0;
      this.accY = 0;
    }

    this.gestureDir = dir;
    this.accX += Math.abs(signedDx);
    this.accY += Math.abs(dy);

    if (this.accY > 0 && this.accX < this.accY * 1.6) return;

    const threshold = Math.max(40, Number(this.settings.threshold) || 90);
    const progress = this.accX / threshold;
    this.updatePill(dir, progress);

    if (this.accX >= threshold) {
      this.lockedUntilIdle = true;
      const cmdId = dir < 0 ? "app:go-back" : "app:go-forward";
      this.app.commands.executeCommandById(cmdId);
      if (this.hideTimer !== null) window.clearTimeout(this.hideTimer);
      this.hideTimer = window.setTimeout(() => this.resetGesture(true), 220);
    }
  }
}

class BelleSwipeNavSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl).setName("Swipe navigation").setHeading();

    new Setting(containerEl)
      .setName("Swipe threshold")
      .setDesc("Lower values trigger navigation sooner (default: 90).")
      .addSlider((slider) =>
        slider
          .setLimits(50, 180, 10)
          .setValue(this.plugin.settings.threshold)
          .setDynamicTooltip()
          .onChange(async (val) => {
            this.plugin.settings.threshold = val;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Invert swipe direction")
      .setDesc("Default matches macOS natural scrolling: swipe right to go back, swipe left to go forward.")
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.invertDirection).onChange(async (val) => {
          this.plugin.settings.invertDirection = val;
          await this.plugin.saveSettings();
        })
      );
  }
}

module.exports = BelleSwipeNavPlugin;
