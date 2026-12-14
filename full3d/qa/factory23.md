# Artwork production and review

Run from the private project root with Node, @napi-rs/canvas and ImageMagick convert installed.

    node --test qa/factory23.test.mjs
    node qa/factory23.mjs ../../qa23/factory --register
    node qa/factory23.mjs ../../qa23/factory --register

The second invocation checks the cache. Use a fresh output directory to force a clean build. The factory stages files outside the running project and never rewrites source artwork. Restrict access to the output folder. The catalog, manifest, source paths, generated textures and QA sheets are private. Do not commit those outputs to the public repository.

## Inputs

Default folder is private-art/mattes. Specify another complete folder as the second path after OUTPUT. Register one JSON job per card using the exact numeric cid, presentation key, name, source filename, scope, provenance and tier. Pass code to check the numeric gameplay ID too. Source files and masks must be inside that folder. Scope must be owner-private or public-approved and attested by the project owner. The program checks the declaration and mapping. It cannot determine legal ownership or visually identify the depicted subject.

Use existing transparent paintings when possible. Provide crop as [x,y,width,height] to isolate artwork from a verified card layout. For complex scenes supply a reviewed SVG path in matte or a same-sized PNG in mask. Use maskMode gray for a white-on-black luminance mask or omit for an alpha mask. For studio images with a known flat background use background with rgb [R,G,B] and tolerance 1 to 90. The compiler removes contiguous border colors and softens the transition. Complex opaque rectangular images are rejected. There is no inference service. Do not auto-approve segmentation.

## Quality and recovery

Read summary.json and coverage.csv for unique counts, manifest.csv or manifest.json for all Community monsters, and requests.csv for missing art and remaining corrections. Priority A is preset Extra Deck, Ritual, level 7 or higher and Junk Meister. Priority B is remaining preset monsters and C is the other Community records. A card can occur in several decks. Counts use unique codes.

Inspect contact sheets, original source, separate alpha, light map, full WebP and 512-pixel LOD. Check identity, face, fingers, isolated effects, wing and tail edges at native resolution. Source-boundary contact and fading are review flags. Runtime integration checks the private catalog against source hashes and generated texture contents. Visual approval additionally needs completeSilhouette, artReviewer and approvedAt after manual review with no flags. No automated flag certifies artwork quality.

Failures are isolated and reported with a nonzero exit code. Fix each job and rerun. The compiler verifies hashes before reusing an output and regenerates corrupt textures. A successful --register stages world/catalog.mjs beside art/holograms for the matching release. Only promote a complete reviewed catalog and its matching texture files together into the private dist tree. Stale cache entries and unused textures are never a distribution list. Restrict the release to entries in the generated catalog.
