# 6. A gallery you walk through

**Decision.** `/gallery` is a 3D promenade: her pictures on a wall, the river on the other side. The page scrolls normally and the scroll position is the place on the walk. The scenery is drawn in code in big pixels; the pictures are real and untouched.

**Why.** Scrolling keeps the back button, the keyboard, touch and the footer working, which a scene that captures the wheel would break. Drawing the scenery in code costs no downloads and follows day and evening.

**What it costs.** three.js, fetched only on this page and after it has loaded. Where WebGL is missing the same pictures are a list, and anyone can choose the list.

**Arabic.** The plan is mirrored, wall on the left, so the words stand over the water in both languages.
