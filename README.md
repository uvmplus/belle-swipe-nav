# Belle Swipe Nav

Browser-style two-finger horizontal trackpad swipe navigation (**Back / Forward**) for [Obsidian](https://obsidian.md) on desktop (macOS / Windows / Linux).

为 Obsidian 桌面端提供与 macOS Safari / Chrome 一致的**触控板双指左右滑动前进/后退**手势。

## Features / 核心特性

- **Natural Trackpad Gestures**：Swipe right with two fingers to go **Back**, swipe left to go **Forward** (matches macOS natural scrolling; direction can be inverted in settings).
- **Edge Pill Feedback**：Smooth floating pill indicator slides in from the left/right edge as you swipe and highlights once the threshold is reached.
- **Momentum / Inertia Guard**：Prevents a single flick from double-jumping multiple notes during macOS trackpad inertia.
- **Smart Scroll Coexistence**：Never hijacks native horizontal scrolling inside wide code blocks, wide tables, Excalidraw canvases, Obsidian Canvas, or embedded iframes until you reach their scroll boundary.
- **Configurable Settings**：Adjust swipe sensitivity threshold (`50–180`, default `90`) and invert swipe direction under **Settings → Belle Swipe Nav**.

## Installation / 安装方式

### Manual Installation
1. Download `main.js`, `manifest.json`, and `styles.css` from the [latest release](https://github.com/uvmplus/belle-swipe-nav/releases/latest).
2. Place them in `<YourVault>/.obsidian/plugins/belle-swipe-nav/`.
3. Reload Obsidian and enable **Belle Swipe Nav** in **Settings → Community plugins**.

## Companion Theme & Plugins
- Theme: [Belle Ink](https://github.com/uvmplus/belle-ink)
- Plugins: [Belle Fold Anchor](https://github.com/uvmplus/belle-fold-anchor) · [Belle Widget Bridge](https://github.com/uvmplus/belle-widget-bridge)

## License

[MIT](LICENSE) © 2026 [uvmplus](https://github.com/uvmplus)
