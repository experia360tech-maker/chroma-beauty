const nonClothingCategory = /beauty|cosmetic|make.?up|skin.?care|lipstick|foundation|fragrance|perfume|nail|mascara|eyeshadow/i;

export function clothingCategories(categories = []) {
  return categories.filter(category => !nonClothingCategory.test(`${category.name || ''} ${category.slug || ''}`));
}
