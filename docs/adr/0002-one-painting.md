# 2. The home page is Worof’s own painting

**Context.** Earlier versions rebuilt the scene from separate drawings and photos. Redrawing her changed her features.
**Decision.** Use the artwork she supplied as the scene. Remove the menu and text that were part of the image, and put real HTML in their place. Animate with small pixel shifts that leave her face alone.
**Cost.** The artwork is 1672 px wide, scaled up 1.5 times for large screens. A larger export would be sharper: replace `public/scene/nile.webp` with the same crop.
