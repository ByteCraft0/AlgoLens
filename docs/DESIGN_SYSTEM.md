# AlgoLens Design System — Developer Dark

## 1. Visual Identity & Design Principles

AlgoLens adheres to a **Developer Dark** aesthetic inspired by modern, restrained code editors and developer tools (VS Code, JetBrains IDEs, GitHub). 

### Principles
- **Minimalist & Utilitarian:** No distracting particle animations, heavy drop shadows, or unreadable glassmorphism.
- **Clear Information Hierarchy:** High visual contrast between code, visualization states, and navigation controls.
- **Accessible & Inclusive:** Information is never conveyed through color alone. Geometric glyphs, status labels, and borders differentiate states for color-blind learners.
- **Offline & Fallback Resilience:** Typography specifies standard system font fallbacks so visual presentation does not degrade when offline.
- **Reduced Motion:** Fully honors the user's `prefers-reduced-motion` operating system preference and in-app setting.

---

## 2. Color Palette Tokens

### Developer Dark Theme (Default)
| Semantic Role | Hex Value | Class Name | Purpose |
|---|---|---|---|
| Main Background | `#0D1117` | `bg-[#0D1117]` | Main canvas and page backdrop |
| Sidebar Background | `#161B22` | `bg-[#161B22]` | Sidebar, card surfaces, headers |
| Elevated Surface | `#1C2128` | `bg-[#1C2128]` | Active list items, inputs, panels |
| Border | `#30363D` | `border-[#30363D]` | Structural dividers, card borders |
| Primary Accent | `#818CF8` | `text-indigo-400` | Primary buttons, active routes, brand |
| Secondary Accent | `#22D3EE` | `text-cyan-400` | Roadmaps, secondary badges |
| Primary Text | `#E6EDF3` | `text-[#E6EDF3]` | Main headings, code characters |
| Secondary Text | `#8B949E` | `text-[#8B949E]` | Captions, muted labels, timestamps |
| State: Success / Final | `#34D399` | `text-emerald-400` | Sorted/finalized items, completed |
| State: Comparison | `#FBBF24` | `text-amber-400` | Elements actively undergoing comparison |
| State: Swap / Modify | `#F472B6` | `text-pink-400` | Swapped, written, or shifted values |
| State: Error / Caution | `#F87171` | `text-rose-400` | Validation errors, destructive warnings |

### Clean Light Alternative Theme
| Semantic Role | Hex Value | Purpose |
|---|---|---|
| Main Background | `#F6F8FA` | Light mode page background |
| Sidebar Background | `#FFFFFF` | Clean white card and sidebar background |
| Elevated Surface | `#F0F2F5` | Light surface for inputs and hovering |
| Border | `#D0D7DE` | Subtle gray dividers |
| Primary Text | `#1F2328` | High-contrast dark charcoal text |
| Secondary Text | `#656D76` | Muted secondary gray text |

---

## 3. Typography & Local Fallbacks

### Interface Font: Inter
```css
font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
```

### Source Code & Numbers: JetBrains Mono
```css
font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
```

---

## 4. Accessible Non-Color State Encoding

To ensure full accessibility for color-blind users (deuteranopia, protanopia, tritanopia), all visualization bar states render geometric symbols and distinct border patterns:

| State | Color | Badge Symbol | Border Style |
|---|---|---|---|
| **Inspected** | Indigo | `●` (Filled Circle) | Solid 1.5px |
| **Comparing** | Amber | `?` (Question Mark) | Solid 1.5px |
| **Swap / Modify** | Pink | `⇄` (Exchange Arrows) | Dashed `2 2` |
| **Finalized** | Emerald | `✓` (Checkmark) | Solid 1.5px |
| **Unsorted** | Charcoal | None | Solid 1.5px |

---

## 5. Reduced Motion Implementation

When `settings.reducedMotion` is enabled or `prefers-reduced-motion: reduce` is detected:
```css
.reduced-motion *,
.reduced-motion ::before,
.reduced-motion ::after {
  animation-duration: 0.01ms !important;
  animation-iteration-count: 1 !important;
  transition-duration: 0.01ms !important;
  scroll-behavior: auto !important;
}
```
All SVG bar shifts and color transitions instantly snap to their destination without animation lag.
