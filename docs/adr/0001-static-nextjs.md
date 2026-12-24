# 1. Static Next.js, no database

_Replaced by decision 3. Pages are still static; the content moved to a database._

**Decision.** Render every page at build time and keep content in typed files.
**Why.** The content changes monthly, not hourly. Static pages are quick, free to host, and mistakes in content fail the build instead of the visit.
**Cost.** Publishing a change means a commit. Repositories sit between pages and content so a CMS can be added later.
