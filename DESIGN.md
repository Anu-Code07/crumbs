# Crumbs design

Big, flat, slightly silly desserts on saturated colour. Everyday is sky blue with a pink doughnut, Diwali is plum with hot pink and marigold, and Christmas is pine green with red and snow.

## Rules

- **A theme changes everything at once:** colours, banner art, products, coupon and block order. Blocks read colours from the theme and never hardcode them.
- **The accent is for one job:** the active tab, the bag badge and the coupon.
- **Any block order must look good.** Every block is 350 wide on a 390 screen, 16 apart, with 22 to 28 corners. Blocks never depend on their neighbours.
- One font, Rethink Sans, at 500, 700 and 800. Hierarchy comes from size.
- No shadows and no gradients.
- Draw desserts with `react-native-svg`, copying the paths in `design/screens`. Make one component per dessert so the banner, grid and product page share it. The HTML stacks all three themes' art with opacity 0 or 1: render only the one you need.

## Blocks

| Type | What it shows |
|---|---|
| `banner` | One huge dessert on the right, headline up to 3 lines, one button |
| `carousel` | Category cards, 116 high. Three share the width, more than three scroll |
| `grid` | Two columns: dessert on a coloured stage, name, price, old price struck through on sale |
| `coupon` | Ticket with a perforation and a dark code button that copies on tap |
| `countdown` | Label and three digit tiles: hours, minutes, seconds |
| `text` | Cupcake icon and one bold sentence on a card |

## Screens

1. **Dashboard:** blocks on the left, real preview in the middle, theme, audience and versions on the right. The Publish button names the audience, such as "Publish to 10%". Add drag to reorder, and keep the arrow buttons for keyboard users.
2. **Home** in everyday, Diwali and Christmas: the same components with different JSON. The tab bar floats, so leave 110 of space at the bottom of the list.
3. **Product:** "Take a bite" eats the doughnut in three taps, then becomes "Fresh one". Flavours change the icing and the name.

## Motion

- **New layout arrives:** blocks glide to their new places with a Reanimated layout transition, new ones fade in, and theme colours cross-fade in 400 ms. This is the demo moment, so make it excellent.
- **Theme art:** garlands sway, snow falls slowly. Pause both off screen.
- **Bite:** the doughnut squashes slightly, the bite pops out, crumbs fall, one medium haptic.
- With Reduce Motion on, show the final state straight away.

## Accessibility

- Touch targets are at least 44
- The countdown is announced once, not every second
- Dessert art has a short label on products and is hidden when decorative
