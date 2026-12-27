// Artwork in the gallery is procedural. The campus photographs listed in
// docs/interior-sources.md inform placement and finishes, never textures.
function galleryFixture(k, g, f, style) {
  return (
    stairAssembly(k, g, f, style) ||
    galleryHallFixture(k, g, f, style) ||
    galleryCollections(k, g, f, style) ||
    galleryPrints(k, g, f, style) ||
    galleryScience(k, g, f, style) ||
    galleryEngineering(k, g, f, style) ||
    galleryMedia(k, g, f, style) ||
    galleryGarden(k, g, f, style) ||
    gallerySport(k, g, f, style) ||
    galleryFurniture(k, g, f, style)
  );
}
