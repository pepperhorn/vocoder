# VOCODER Design System — Signal Lab 2049

Tyrell Corp aesthetic. Blade Runner neon. Dark obsidian panels with cyan CRT phosphor, magenta danger glow, amber Edison-bulb warmth.

## Colors

```css
--ink:      #05030e;  /* deep midnight bg */
--obsidian: #0b0818;  /* panel surface */
--phosphor: #15f7ff;  /* cyan CRT, primary accent */
--magenta:  #ff2e88;  /* danger / active state */
--amber:    #ffa94d;  /* edison glow / VU */
--violet:   #8a2be2;  /* secondary accent */
--bone:     #e6f0ff;  /* primary text */
```

## Typography

- **Display:** Chakra Petch (400 / 600 / 700) — angular, cyberpunk, used for headings, labels, button text
- **Body / Mono:** JetBrains Mono (400 / 500 / 700) — readouts, parameter values, small UI text

Always pair display + mono. Never use serif. Never use generic sans.

## Spacing

```
4px   xs   tight
8px   sm   default gap
14px  md   panel padding
20px  lg   section gap
28px  xl   page padding
```

## Glow system

Three intensities, layered as box-shadows (not blur — crisper):

```css
--glow-sm: 0 0 6px <color>;       /* text glow */
--glow-md: 0 0 14px <color>;      /* surface glow */
--glow-lg: 0 0 30px <color>;      /* dramatic */
```

Always paired with a low-opacity wider halo:
```css
text-shadow:
  0 0 6px var(--phosphor),
  0 0 14px rgba(21, 247, 255, 0.4);
```

## Atmospherics

- **Scanlines:** SVG repeating-linear-gradient overlay, ~6% opacity, fixed
- **Grain:** SVG fractal noise, ~3.5% opacity, fixed
- **Vignette:** inset box-shadow on CRT screens
- **Flicker:** keyframe animation on CRT, 6s loop
- **Chromatic aberration:** clip-path split on logo, cyan top / magenta bottom, ±2px translateX

## Components

### CRT bezel
Outer: linear-gradient(145deg, #0e0a1a, #060311), 12px radius, 6px padding
Inner: #020108, 8px radius, vignette

### Panel
Background: var(--obsidian)
Border: 1px solid rgba(138, 43, 226, 0.18)
Radius: 6px

### Pedal (effect visual A)
Colored enclosure with effect-specific tint, knobs, LED, footswitch.
Drag handle on top. Bypass switch on the LED. Knobs are styled range inputs.
Disabled: opacity 0.35, saturate 0.2.

### Bulb (effect visual B)
Brass-base + glass envelope SVG. Filament animates with bulb-glow keyframe.
Color filter on filament + drop-shadow for the glow. Edison vibe.

## Voice

Direct, technical, slightly cold. Like reading a deep-cut hardware manual.
Labels in ALL CAPS with letterspacing 0.15em–0.3em.
Avoid friendly copy. Embrace operator/engineer tone.
