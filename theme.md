# ZSpace Theme System

## Color Palette
- Background: `hsl(220 33% 98%)` for a soft, clean workspace canvas.
- Surface: `hsl(0 0% 100%)` for cards, sidebars, and raised panels.
- Text: `hsl(225 28% 13%)` for primary copy and `hsl(222 11% 43%)` for secondary copy.
- Border: `hsl(220 24% 89%)` for quiet structure.
- Primary: `hsl(236 74% 59%)` for AI and high-emphasis product actions.
- Accent set: sky, cyan, emerald, amber, orange, rose, violet, and fuchsia for navigation and workspace object types.

## Typography
- Base family: Inter with system sans-serif fallbacks.
- Small labels: `12px` to `14px`, medium weight.
- Body text: `14px` to `16px`, regular or medium weight.
- Section titles: `18px` to `24px`, semibold.
- Display copy: `30px` to `32px`, semibold with normal letter spacing.

## Spacing
- Layout gutters: `16px` mobile, `24px` tablet, `32px` desktop.
- Component padding: `12px` for compact controls, `20px` to `24px` for panels.
- Sidebar widths: `280px` expanded and `80px` collapsed.
- Standard gaps: `12px`, `16px`, `20px`, and `24px`.

## Radius
- Cards and controls: `8px`.
- Avatars, badges, and pills: fully rounded.
- Logo mark: `8px` with smaller internal mosaic tiles.

## Shadows
- Soft panel shadow: `0 18px 45px rgb(15 23 42 / 0.07)`.
- Sidebar or overlay shadow: `0 24px 70px rgb(15 23 42 / 0.1)`.
- Prefer subtle elevation over heavy contrast.

## Animation
- Use `200ms` for hover and press feedback.
- Use `300ms` for sidebar width and drawer transform changes.
- Favor ease-out transitions, small vertical lifts, and opacity changes.
- Keep motion functional and quiet.

## Component Rules
- Navigation items pair colorful icon tiles with neutral labels.
- Collapsed sidebar shows only logo, icons, avatar, and hover tooltips.
- Cards should remain compact with readable headings and generous row spacing.
- Primary actions use slate or primary color; object-specific actions use the accent set.
- Avoid decorative background blobs; use real UI previews and content states.

## Dark Mode
- Dark mode is supported through `[data-theme="dark"]`.
- Dark surfaces use deep slate values with the same accent families.
- Keep borders visible but soft, and raise shadow opacity slightly for depth.
