# Internal links ("Related Links") — disabled

The internal-links accordion (the CMS `internalSection`, plus the hardcoded links on the blog
listing) is commented out on every page. The data is still in the CMS and the code is still in
place, only commented, so it can be switched back on.

In each of those places an **empty** related-links accordion is shown instead: it keeps the CMS
title (or "Related Links") and has no links inside.

- `<RelatedLinksPlaceholder />` (`src/components/category/courses/overview/RelatedLinksPlaceholder.tsx`),
  same look as `CourseRelatedLinks`
- on category pages, the generic `Accordion` with an empty value

Every spot is marked with the comment **`INTERNAL-LINKS-DISABLED`**. To find them all:

```bash
grep -rn "INTERNAL-LINKS-DISABLED" src
```

The bottom section ("SEO Rich Content", `bottomSection`) is **not** affected and still renders.

## Where it is commented out

Line numbers are as of the change that disabled the section; search for the marker if they drift.

| Page | File | What to restore |
|---|---|---|
| Course pages `/<category>/<course>[/<city>]` | `src/app/[slug]/[...course]/page.tsx` (~347, ~357, import ~7) | Restore the wrapper condition `(course.bottomSection?.value \|\| course.internalSection?.value) && (`, uncomment the `CourseRelatedLinks` block, uncomment the import |
| Category pages `/<category>` | `src/app/[slug]/page.tsx` (~179) | Uncomment the `category.internalSection` accordion |
| Service pages `/services/<service>` | `src/app/services/[slug]/page.tsx` (~333, ~343, import ~8) | Restore the wrapper condition, uncomment the `CourseRelatedLinks` block, uncomment the import |
| Pattern pages `/info/<pattern>` | `src/app/info/[patternSlug]/page.tsx` (~303, ~313, import ~17) | Restore the wrapper condition, uncomment the `CourseRelatedLinks` block, uncomment the import |
| FAQ page `/faq` | `src/app/faq/page.tsx` (~87, ~97, import ~5) | Replace `true ? (` with the original condition in the comment above it, uncomment the `CourseRelatedLinks` block, uncomment the import |
| Blog posts `/blog/<slug>` | `src/components/Blogs/ArticleBody/elements/Body.tsx` (~225, import ~2) | Uncomment the `article.internalSection` block, uncomment the import |
| Blog listing `/blog` (hardcoded links in `src/lib/seo-registry.tsx`) | `src/app/blog/page.tsx` (~45, ~60, imports ~10 and ~12) | Uncomment `const cityContent = getCityContentByPath('/blog')`, the `cityContent` block and both imports |

`src/lib/seo-registry.tsx` itself is unchanged. Its other link lists (`/`, `/companies`,
`/careers`) were not rendered anywhere before this change either.

## Turning it back on

1. Do the "What to restore" step for each row above and delete each `INTERNAL-LINKS-DISABLED` comment.
2. Delete the placeholder line under each restored block (`grep -rn "RelatedLinksPlaceholder" src`
   and, on the category page, the `Accordion` with `value: ""`), then delete
   `src/components/category/courses/overview/RelatedLinksPlaceholder.tsx`.
3. `grep -rn "INTERNAL-LINKS-DISABLED" src` should return nothing.
4. `npx tsc --noEmit` and `npx eslint src` (no new unused-import warnings).
5. Check one page of each kind shows the links again.
