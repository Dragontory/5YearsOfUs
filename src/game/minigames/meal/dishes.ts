/**
 * The dishes the game can draw, for the meal game (and the food on the tables). They are
 * examples of what a night market might serve, not memories: the content chooses which
 * appear and what each is called.
 */
export const DISH_KINDS = [
  'ramen',
  'sushi',
  'dumplings',
  'bibimbap',
  'tteokbokki',
  'fried-chicken',
  'kimbap',
  'onigiri',
  'curry',
  'boba',
  'coffee',
  'matcha',
  'fruit-tea',
  'cake',
  'mochi',
  'ice-cream',
  'taiyaki',
  'bingsu',
] as const;
export type DishKind = (typeof DISH_KINDS)[number];

/** What a dish is called when the content doesn't give it a name. */
export const DISH_NAMES: Readonly<Record<DishKind, string>> = {
  ramen: 'Ramen',
  sushi: 'Sushi',
  dumplings: 'Dumplings',
  bibimbap: 'Bibimbap',
  tteokbokki: 'Tteokbokki',
  'fried-chicken': 'Fried chicken',
  kimbap: 'Kimbap',
  onigiri: 'Onigiri',
  curry: 'Curry rice',
  boba: 'Boba tea',
  coffee: 'Latte',
  matcha: 'Matcha latte',
  'fruit-tea': 'Fruit tea',
  cake: 'Strawberry cake',
  mochi: 'Mochi',
  'ice-cream': 'Ice cream',
  taiyaki: 'Taiyaki',
  bingsu: 'Bingsu',
};

/** Dishes served hot: they steam on the tray. */
export const HOT_DISHES: ReadonlySet<DishKind> = new Set<DishKind>([
  'ramen',
  'dumplings',
  'bibimbap',
  'tteokbokki',
  'curry',
  'coffee',
  'matcha',
]);

/** The meal game: how many courses (rows of dishes to choose from), and dishes in each. */
export const MEAL_COURSES = { min: 1, max: 5 } as const;
export const MEAL_CHOICES = { min: 2, max: 4 } as const;
