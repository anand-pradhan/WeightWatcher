import type { FoodColor } from "@/types";

/**
 * Food → color classification based on the official Noom food color chart.
 *
 * GREEN  = low calorie density, eat freely
 * YELLOW = moderate calorie density, eat mindfully
 * ORANGE = high calorie density / processed, limit
 * (stored as "orange"; labeled "Red" in UI when display_orange_as_red = true)
 */
const FOOD_COLOR_MAP: Record<string, FoodColor> = {

  // ═══════════════════════════════════════════════════════════════
  // GREEN FOODS
  // ═══════════════════════════════════════════════════════════════

  // ── Green: Fruits ─────────────────────────────────────────────
  tomato: "green", tomatoes: "green",
  "cherry tomato": "green", "cherry tomatoes": "green",
  kiwi: "green", kiwifruit: "green",
  watermelon: "green",
  strawberry: "green", strawberries: "green",
  orange: "green", oranges: "green",
  grape: "green", grapes: "green",
  raspberry: "green", raspberries: "green",
  pineapple: "green",
  blueberry: "green", blueberries: "green",
  apple: "green", apples: "green",
  pear: "green", pears: "green",
  banana: "green", bananas: "green",
  cherry: "green", cherries: "green",
  peach: "green", peaches: "green",
  mango: "green", mangoes: "green",
  fig: "green", figs: "green",
  grapefruit: "green", grapefruits: "green",
  cantaloupe: "green", melon: "green",
  honeydew: "green",
  plum: "green", plums: "green",
  tangerine: "green", tangerines: "green",
  clementine: "green", clementines: "green",
  mandarin: "green", mandarins: "green",
  lemon: "green", lime: "green",
  papaya: "green", guava: "green",
  pomegranate: "green",
  blackberry: "green", blackberries: "green",
  passionfruit: "green",
  "pomegranate seeds": "green", "pomegranate arils": "green",
  "mixed berries": "green", "berry mix": "green", "mixed fruit": "green",
  "fruit salad": "green", berries: "green",

  // ── Green: Grains ─────────────────────────────────────────────
  "whole wheat": "green",
  "whole wheat bread": "green",
  "whole grain bread": "green",
  "whole wheat english muffin": "green", "english muffin": "green",
  "whole grain": "green",
  "whole grain pasta": "green", "whole wheat pasta": "green", "whole wheat spaghetti": "green",
  "whole grain pita": "green", "whole wheat pita": "green", pita: "green",
  "whole grain rice": "green",
  quinoa: "green",
  porridge: "green",
  "brown rice": "green",
  "wild rice": "green",
  "rasam rice": "green",
  "oat bran": "green",
  barley: "green",
  "12-grain bread": "green", "multigrain bread": "green",
  "brown rice noodles": "green",
  oatmeal: "green", oats: "green", "rolled oats": "green", "steel cut oats": "green",
  "soba noodles": "green", "buckwheat noodles": "green", soba: "green",
  "corn tortilla": "green", "corn tortillas": "green", "small corn tortilla": "green",
  bulgur: "green", "bulgur wheat": "green", "cracked wheat": "green",
  "sprouted bread": "green", "ezekiel bread": "green", "sprouted wheat bread": "green",

  // ── Green: Vegetables ─────────────────────────────────────────
  // Potatoes in plain/boiled/steamed form are green; roasted/mashed remain yellow
  potato: "green", potatoes: "green", "white potato": "green", "boiled potato": "green", "steamed potato": "green",
  "sweet potato": "green", "sweet potatoes": "green",
  radish: "green", radishes: "green",
  lettuce: "green", romaine: "green",
  cucumber: "green", cucumbers: "green",
  mushroom: "green", mushrooms: "green",
  "bell pepper": "green", "bell peppers": "green",
  "red pepper": "green", "green pepper": "green", "yellow pepper": "green",
  peppers: "green", pepper: "green",
  carrot: "green", carrots: "green",
  "green salad": "green", salad: "green", "side salad": "green",
  "green beans": "green", "string beans": "green", "snap beans": "green",
  onion: "green", onions: "green", shallot: "green", shallots: "green",
  peas: "green", pea: "green",
  spinach: "green",
  "brussels sprouts": "green", "brussels sprout": "green",
  zucchini: "green", courgette: "green",
  corn: "green", "corn on the cob": "green", sweetcorn: "green",
  "spaghetti squash": "green", squash: "green", butternut: "green",
  asparagus: "green",
  artichoke: "green", artichokes: "green",
  eggplant: "green", aubergine: "green",
  cabbage: "green", "red cabbage": "green", "napa cabbage": "green",
  kale: "green",
  broccoli: "green",
  cauliflower: "green",
  celery: "green",
  beet: "green", beets: "green", beetroot: "green",
  "bok choy": "green", "pak choy": "green",
  leek: "green", leeks: "green",
  fennel: "green",
  chard: "green", "swiss chard": "green",
  "collard greens": "green", collards: "green",
  "turnip greens": "green",
  arugula: "green", watercress: "green",
  microgreens: "green",
  sprouts: "green", "bean sprouts": "green",
  "snap peas": "green", "snow peas": "green", "sugar snap peas": "green",
  okra: "green",
  jicama: "green", radicchio: "green",
  endive: "green", escarole: "green",
  "mixed greens": "green", "mixed vegetables": "green",

  // ── Green: Protein ────────────────────────────────────────────
  shrimp: "green", prawns: "green",
  "egg white": "green", "egg whites": "green",
  "white fish": "green", "white fish fillet": "green",
  "crab meat": "green",
  "raw oyster": "green", oyster: "green", oysters: "green",
  "mahi mahi": "green", mahi: "green",
  lobster: "green",
  tofu: "green",

  // ── Green: Soups (broth-based / low calorie) ─────────────────
  broth: "green", "chicken broth": "green", "vegetable broth": "green", "bone broth": "green",
  "miso soup": "green", "miso broth": "green",
  "butternut squash soup": "green",
  "cabbage soup": "green",
  "spinach soup": "green",
  "tomato and lentil soup": "green", "tomato lentil soup": "green",
  "vegetable barley soup": "green",
  "vegetable pho": "green", pho: "green",
  "homemade chicken noodle soup": "green", "light chicken noodle soup": "green",

  // ── Green: Snacks ─────────────────────────────────────────────
  "unsweetened applesauce": "green", applesauce: "green",
  pickles: "green", pickle: "green",

  // ── Green: Beverages ─────────────────────────────────────────
  "skim milk": "green", "skimmed milk": "green",
  "almond milk": "green",
  "cashew milk": "green",
  "non-fat latte": "green", "nonfat latte": "green",
  "vitamin water": "green",
  "unsweetened soy milk": "green",
  "tomato juice": "green",
  "beet juice": "green",
  "carrot juice": "green",
  kombucha: "green", "fermented tea": "green",
  "vegetable juice": "green", "V8": "green", "green juice": "green",
  "soy latte": "green", "coffee with soy milk": "green",
  "fruit-only smoothie": "green", "green smoothie": "green", "fruit smoothie no added sugar": "green",
  tea: "green", "unsweetened tea": "green", "herbal tea": "green", "green tea": "green",
  coffee: "green", espresso: "green", americano: "green",
  water: "green",

  // ── Green: Condiments & Snacks ────────────────────────────────
  sauerkraut: "green",
  salsa: "green",
  "hot sauce": "green", "hot sauces": "green",
  "buffalo sauce": "green", "frank's redhot": "green", "wing sauce": "green",
  "spicy mustard": "green",
  vinegar: "green", vinegars: "green", "apple cider vinegar": "green", "rice vinegar": "green",
  "lemon juice": "green", "lime juice": "green", "lemon and lime juice": "green",
  horseradish: "green",
  "fish sauce": "green",
  "tomato sauce": "green", "tomato pasta sauce": "green",
  kimchi: "green",

  // ── Green: Dairy (Non-Fat) ────────────────────────────────────
  "nonfat yogurt": "green", "non-fat yogurt": "green", "fat-free yogurt": "green",
  "nonfat greek yogurt": "green", "non-fat greek yogurt": "green",
  "nonfat cheese sticks": "green", "non-fat cheese sticks": "green", "fat-free cheese": "green",
  "nonfat cottage cheese": "green", "non-fat cottage cheese": "green",
  "nonfat cheese": "green", "non-fat cheese": "green",
  "nonfat milk": "green", "non-fat milk": "green", "skim milk yogurt": "green",
  "nonfat sour cream": "green", "fat-free sour cream": "green", "non-fat sour cream": "green",
  "non-fat cream cheese": "green", "fat-free cream cheese": "green", "non-fat cream cheese spread": "green",
  "non-fat half and half": "green", "fat-free half and half": "green",
  "cheese sticks": "green", "string cheese nonfat": "green",

  // ═══════════════════════════════════════════════════════════════
  // YELLOW FOODS
  // ═══════════════════════════════════════════════════════════════

  // ── Yellow: Fruits ────────────────────────────────────────────
  olives: "yellow", olive: "yellow",
  "dried apricots": "yellow", "dried apricot": "yellow",
  prunes: "yellow", prune: "yellow",
  persimmons: "yellow", persimmon: "yellow",
  "canned pineapple": "yellow", "canned pineapples": "yellow",
  avocado: "yellow", guacamole: "yellow",
  plantain: "yellow", plantains: "yellow",

  // ── Yellow: Grains ────────────────────────────────────────────
  rice: "yellow",
  "basmati rice": "yellow", basmati: "yellow", "fried rice": "yellow",
  "coconut rice": "yellow",
  "yellow rice": "yellow",
  "rice noodles": "yellow",
  "white english muffin": "yellow",
  spaghetti: "yellow", pasta: "yellow", noodles: "yellow", lasagna: "yellow",
  "low carb tortilla": "yellow", "low-carb tortilla": "yellow", "low carb wrap": "yellow",
  "keto bread": "yellow", "low carb bread": "yellow",
  "rye bread": "yellow", rye: "yellow",
  stuffing: "yellow",
  couscous: "yellow",
  farro: "yellow", millet: "yellow",

  // ── Yellow: Vegetables (cooked / prepared forms) ─────────────
  // Plain potato is green; prepared forms (roasted, mashed, baked) are yellow
  garlic: "yellow",
  "roasted potato": "yellow", "roasted potatoes": "yellow",
  "mashed potato": "yellow", "mashed potatoes": "yellow",
  "baked potato": "yellow",
  yam: "yellow", yams: "yellow",
  "canned corn": "yellow", "sweet corn canned": "yellow",
  "grilled onions": "yellow", "caramelized onions": "yellow", "sauteed onions": "yellow",
  "pickled beets": "yellow", "marinated beets": "yellow",
  "fried mushrooms": "yellow", "sauteed mushrooms": "yellow",

  // ── Yellow: Legumes / Seeds ───────────────────────────────────
  lentil: "yellow", lentils: "yellow", dal: "yellow",
  edamame: "yellow",
  "baked beans": "yellow",
  "kidney beans": "yellow", "kidney bean": "yellow",
  "black beans": "yellow", "black bean": "yellow",
  "white beans": "yellow", "white bean": "yellow",
  "navy beans": "yellow", "navy bean": "yellow",
  "pinto beans": "yellow", "pinto bean": "yellow",
  "red beans": "yellow", "red bean": "yellow",
  "black-eyed peas": "yellow", "black eyed peas": "yellow", "black-eyed beans": "yellow",
  beans: "yellow", bean: "yellow",
  tempeh: "yellow",
  seitan: "yellow",
  "quinoa salad": "yellow",
  chickpeas: "yellow", chickpea: "yellow",
  hummus: "yellow",

  // ── Yellow: Snacks ────────────────────────────────────────────
  popcorn: "yellow", "air popped popcorn": "yellow", "air-popped popcorn": "yellow",
  sushi: "yellow", sashimi: "yellow", maki: "yellow", nigiri: "yellow",
  "avocado toast": "yellow",
  "baba ganoush": "yellow", "baba ghanoush": "yellow",
  coleslaw: "yellow",
  "greek salad": "yellow",
  "kale salad": "yellow",
  "pasta salad": "yellow",
  "potato salad": "yellow",
  "caesar salad": "yellow",
  "turkey sandwich": "yellow",
  "veggie pizza": "yellow", "vegetable pizza": "yellow",
  "bread and butter pickles": "yellow",
  "sugar-free chocolate pudding": "yellow", "sugar-free pudding": "yellow",
  "acai bowl": "yellow",
  "yorkshire pudding": "yellow",
  "fruit cup": "yellow",
  "banana pancake": "yellow",
  "rice pudding": "yellow",
  "fruit cocktail": "yellow",

  // ── Yellow: Protein ───────────────────────────────────────────
  "quail egg": "yellow",
  "crab cakes": "yellow", "crab cake": "yellow",
  steak: "yellow",
  fish: "yellow",
  tuna: "yellow", "canned tuna": "yellow",
  egg: "yellow", eggs: "yellow", "whole egg": "yellow", "hard boiled egg": "yellow", "boiled egg": "yellow",
  "egg salad": "yellow",
  turkey: "yellow", "turkey breast": "yellow", "ground turkey": "yellow", "turkey sausage": "yellow",
  "chicken breast": "yellow", "grilled chicken": "yellow", chicken: "yellow",
  "rotisserie chicken": "yellow", "shredded chicken": "yellow", "baked chicken": "yellow",
  ham: "yellow", "deli ham": "yellow", "lean ham": "yellow",
  prosciutto: "yellow", "parma ham": "yellow",
  "lean pork": "yellow", "pork loin": "yellow", "pork tenderloin": "yellow", "pork chop": "yellow",
  "pulled pork": "yellow", "slow cooked pork": "yellow",
  "lean beef": "yellow", "lean ground beef": "yellow", "beef roast": "yellow", "pot roast": "yellow",
  "lean lamb": "yellow",
  "deli meat": "yellow", "deli meats": "yellow", "lunch meat": "yellow",
  "duck breast": "yellow",
  "canadian bacon": "yellow",
  salmon: "yellow", "salmon fillet": "yellow", "smoked salmon": "yellow", lox: "yellow",
  tilapia: "yellow", cod: "yellow", haddock: "yellow", halibut: "yellow",
  trout: "yellow", "sea bass": "yellow", bass: "yellow",
  scallop: "yellow", scallops: "yellow",
  clam: "yellow", clams: "yellow",
  mussel: "yellow", mussels: "yellow",
  seafood: "yellow",

  // ── Yellow: Beverages ─────────────────────────────────────────
  "diet soda": "yellow", "diet sodas": "yellow", "diet coke": "yellow", "diet pepsi": "yellow", "zero sugar soda": "yellow",
  "club soda": "yellow", "sparkling water": "yellow", seltzer: "yellow",
  beer: "yellow", lager: "yellow", ale: "yellow", "IPA": "yellow", "light beer": "yellow", "light beers": "yellow",
  wine: "yellow", "rosé wine": "yellow", "rose wine": "yellow", prosecco: "yellow",
  "grapefruit juice": "yellow",
  "orange juice": "yellow",
  "fruit smoothie": "yellow", smoothie: "yellow", "super green smoothie": "yellow",
  "rice milk": "yellow",
  "unsweetened cranberry juice": "yellow", "cranberry juice": "yellow",
  "vodka soda": "yellow", "rum and diet coke": "yellow",
  lemonade: "yellow", limeade: "yellow",
  "unsweetened apple juice": "yellow",
  "ginger ale": "yellow", "ginger beer": "yellow",
  "cafe latte": "yellow", latte: "yellow", "flat white": "yellow", cappuccino: "yellow",
  "chai tea": "yellow", "chai latte": "yellow",
  "soy milk": "yellow",
  "oat milk latte": "yellow",
  "tea with milk": "yellow", "tea w/milk": "yellow",

  // ── Yellow: Soups ────────────────────────────────────────────
  "tomato bisque": "yellow", "tomato soup": "yellow",
  "cream of potato": "yellow",
  "clam chowder": "yellow", "new england clam chowder": "yellow",
  chili: "yellow",
  "beef chili": "yellow",
  "beef and veggie stew": "yellow", "beef stew": "yellow",
  "split pea soup": "yellow",
  "chicken tortilla soup": "yellow",
  "broccoli cheddar soup": "yellow",
  "cream of mushroom soup": "yellow",
  "turkey noodle soup": "yellow", "chicken noodle soup": "yellow",
  "vegetable soup": "yellow", minestrone: "yellow",
  soup: "yellow",

  // ── Yellow: Condiments ────────────────────────────────────────
  splenda: "yellow", stevia: "yellow", equal: "yellow", "sugar substitute": "yellow",
  gravy: "yellow",
  "oyster sauce": "yellow",
  "cacao powder": "yellow", "cocoa powder": "yellow",
  "balsamic vinegar": "yellow",
  mustard: "yellow", "dijon mustard": "yellow", "yellow mustard": "yellow", "whole grain mustard": "yellow",
  ketchup: "yellow", "tomato ketchup": "yellow",
  "soy sauce": "yellow", "low sodium soy sauce": "yellow", tamari: "yellow", "coconut aminos": "yellow",
  sriracha: "yellow", "siracha": "yellow", "chili sauce": "yellow",
  "worcestershire sauce": "yellow", worcestershire: "yellow",
  "sweet pickle relish": "yellow", "pickle relish": "yellow",
  "pizza sauce": "yellow",
  "dried basil": "yellow",
  "sugar-free jelly": "yellow",
  "hot mustard": "yellow",

  // ── Yellow: Dairy (Low/Light Fat) ─────────────────────────────
  "light cream cheese": "yellow", "low-fat cream cheese": "yellow",
  "low-fat yogurt": "yellow", "low fat yogurt": "yellow",
  "greek yogurt": "yellow", yogurt: "yellow",
  "low-fat milk": "yellow", "low fat milk": "yellow", "1% milk": "yellow", "2% milk": "yellow",
  milk: "yellow", "reduced-fat milk": "yellow",
  "low-fat cottage cheese": "yellow", "low fat cottage cheese": "yellow",
  "low-fat cheese": "yellow",
  "string cheese": "yellow",
  "part-skim mozzarella": "yellow", mozzarella: "yellow",
  ricotta: "yellow", "part-skim ricotta": "yellow",

  // ═══════════════════════════════════════════════════════════════
  // ORANGE / RED FOODS
  // ═══════════════════════════════════════════════════════════════

  // ── Orange: Fruits (dried/high sugar) ────────────────────────
  dates: "orange", date: "orange",
  raisins: "orange", raisin: "orange",
  "dried cranberries": "orange", "craisins": "orange",

  // ── Orange: Protein (fatty/processed meats) ───────────────────
  bacon: "orange",
  "turkey bacon": "orange",
  "80% beef": "orange", "80% ground beef": "orange", "ground beef": "orange", "beef burger": "orange",
  sausage: "orange", "pork sausage": "orange",
  "fried chicken": "orange",
  "hot dog": "orange", hotdog: "orange",
  salami: "orange", pepperoni: "orange", "cured meats": "orange",
  "chicken wings": "orange", wings: "orange",
  "chicken nuggets": "orange", nuggets: "orange",
  meatball: "orange", meatballs: "orange",
  quiche: "orange",
  "corned beef": "orange", pastrami: "orange",
  ribs: "orange", "bbq ribs": "orange", "pork ribs": "orange", "baby back ribs": "orange",
  brisket: "orange",
  "pork belly": "orange",
  chorizo: "orange",
  "fried shrimp": "orange",
  hamburger: "orange", burger: "orange",
  veal: "orange",

  // ── Orange: Dairy (full fat) ──────────────────────────────────
  butter: "orange",
  margarine: "orange",
  ghee: "orange", "clarified butter": "orange",
  "full fat cheese": "orange", "full-fat cheese": "orange",
  "goat cheese": "orange", feta: "orange",
  "whole milk": "orange", "full fat milk": "orange",
  "half and half": "orange", "half & half": "orange",
  "cream cheese": "orange",
  cheddar: "orange", brie: "orange", camembert: "orange",
  gouda: "orange", parmesan: "orange",
  cheese: "orange",
  "ice cream": "orange",
  "full-fat yogurt": "orange", "full fat yogurt": "orange", "whole milk yogurt": "orange",
  "sour cream": "orange",
  cream: "orange", "heavy cream": "orange", "whipping cream": "orange",
  "whipped cream": "orange",
  "coffee creamer": "orange", "liquid creamer": "orange",
  "cottage cheese curds": "orange",
  "cottage cheese": "orange", "full fat cottage cheese": "orange",

  // ── Orange: Grains (refined/processed) ───────────────────────
  "white bread": "orange",
  biscuit: "orange", biscuits: "orange",
  "pita bread": "orange",
  "hamburger bun": "orange", "hamburger buns": "orange",
  "hot dog bun": "orange", "hot dog buns": "orange",
  "french bread": "orange",
  "flour tortilla": "orange", "flour tortillas": "orange", "regular tortilla": "orange",
  croissant: "orange", croissants: "orange",
  roti: "orange",
  granola: "orange",
  "dinner roll": "orange", "dinner rolls": "orange",
  naan: "orange",
  saltines: "orange", crackers: "orange", cracker: "orange",
  "sourdough bread": "orange", sourdough: "orange",
  waffle: "orange", waffles: "orange",
  muffin: "orange", muffins: "orange",
  "corn flakes": "orange", cornflakes: "orange",
  falafel: "orange",
  "banana bread": "orange", "quick bread": "orange", "corn bread": "orange",
  "digestive biscuits": "orange", "digestive biscuit": "orange",
  "garlic bread": "orange",
  bagel: "orange", bagels: "orange",
  pretzels: "orange", pretzel: "orange",
  "sweetened oatmeal": "orange", "flavored oatmeal": "orange", "instant oatmeal sweetened": "orange",
  "all-purpose flour": "orange", "white flour": "orange",

  // ── Orange: Snacks ────────────────────────────────────────────
  "nut butter": "orange", "nut butters": "orange",
  "peanut butter": "orange",
  "almond butter": "orange", "cashew butter": "orange",
  nuts: "orange",
  almond: "orange", almonds: "orange",
  walnut: "orange", walnuts: "orange",
  cashew: "orange", cashews: "orange",
  peanut: "orange", peanuts: "orange",
  pecan: "orange", pecans: "orange",
  pistachio: "orange", pistachios: "orange",
  "mixed nuts": "orange",
  "tortilla chips": "orange",
  "potato chips": "orange", chips: "orange",
  "sunflower seeds": "orange",
  "rice cakes": "orange", "rice cake": "orange",
  "protein bar": "orange", "protein bars": "orange",
  "trail mix": "orange",
  "flax seeds": "orange", flaxseed: "orange", flaxseeds: "orange",
  seeds: "orange",
  "chia seeds": "orange",
  "pumpkin seeds": "orange",
  "hemp seeds": "orange",
  pizza: "orange",
  "french fries": "orange", fries: "orange",
  "onion rings": "orange",
  "sweet potato fries": "orange",
  "fried onions": "orange", "crispy onions": "orange",
  "fried pickles": "orange",
  nachos: "orange",
  "fast food": "orange",

  // ── Orange: Beverages ─────────────────────────────────────────
  "red wine": "orange",
  champagne: "orange",
  "regular soda": "orange", soda: "orange", "soft drink": "orange", cola: "orange",
  "hot chocolate": "orange", "hot cocoa": "orange",
  vodka: "orange",
  margarita: "orange",
  "apple cider": "orange",
  frappuccino: "orange",
  whiskey: "orange", whisky: "orange", bourbon: "orange", scotch: "orange",
  rum: "orange", gin: "orange", tequila: "orange",
  cocktail: "orange", alcohol: "orange", liquor: "orange",
  "energy drink": "orange", "red bull": "orange", "monster energy": "orange",
  "oat milk": "orange", "oat drink": "orange",
  "chocolate milk": "orange",
  "grape juice": "orange",
  "protein shake": "orange", "protein shakes": "orange",
  "specialty coffee": "orange", mocha: "orange",

  // ── Orange: Soups ─────────────────────────────────────────────
  ramen: "orange", "instant ramen": "orange", "instant noodles": "orange",
  "potato soup": "orange", "cream of potato soup": "orange", "baked potato soup": "orange",

  // ── Orange: Desserts ──────────────────────────────────────────
  sugar: "orange",
  "dark chocolate": "orange",
  chocolate: "orange",
  cake: "orange", "birthday cake": "orange",
  cookie: "orange", cookies: "orange",
  brownie: "orange", brownies: "orange",
  donut: "orange", doughnut: "orange", donuts: "orange",
  "apple pie": "orange", pie: "orange",
  candy: "orange",
  cheesecake: "orange",
  cupcake: "orange", cupcakes: "orange",
  "cinnamon roll": "orange",
  pastry: "orange", pastries: "orange",
  pudding: "orange",
  "milk chocolate": "orange",
  "candy bar": "orange",

  // ── Orange: Condiments / Oils ─────────────────────────────────
  "olive oil": "orange", "vegetable oil": "orange", "canola oil": "orange", "avocado oil": "orange", "sesame oil": "orange",
  "ranch dressing": "orange", ranch: "orange",
  mayonnaise: "orange", mayo: "orange",
  jam: "orange", jelly: "orange",
  "barbecue sauce": "orange", "bbq sauce": "orange",
  "oil and vinegar": "orange", "oil & vinegar dressing": "orange",
  "salad dressing": "orange", "caesar dressing": "orange",
  pesto: "orange",
  "coconut oil": "orange",
  "coconut milk": "orange", "full fat coconut milk": "orange",
  tahini: "orange", "sesame paste": "orange",
  honey: "orange",
  "maple syrup": "orange",
  croutons: "orange", "seasoned croutons": "orange",
  hollandaise: "orange",
  "agave syrup": "orange",
  agave: "orange",
  chutney: "orange", "mango chutney": "orange",
  marmite: "orange", vegemite: "orange",
};

type DetectionResult = {
  color: FoodColor;
  confidence: "high" | "medium" | "low";
  matchedOn: string;
};

/**
 * Detects the food color category from a free-text description.
 * Returns null if no match is found.
 *
 * Matching priority:
 *  1. Full description exact match
 *  2. Multi-word phrase contained within description (longest match wins)
 *  3. Per-word token match with majority-vote scoring
 */
export function detectFoodColor(description: string): DetectionResult | null {
  if (!description || description.trim().length < 2) return null;

  const lower = description.toLowerCase().trim();

  // 1. Exact full match
  if (FOOD_COLOR_MAP[lower]) {
    return { color: FOOD_COLOR_MAP[lower], confidence: "high", matchedOn: lower };
  }

  // 2. Multi-word phrase contained in description (prefer longest match)
  const multiWordKeys = Object.keys(FOOD_COLOR_MAP)
    .filter((k) => k.includes(" "))
    .sort((a, b) => b.length - a.length); // longest first

  for (const key of multiWordKeys) {
    if (lower.includes(key)) {
      return { color: FOOD_COLOR_MAP[key], confidence: "high", matchedOn: key };
    }
  }

  // 3. Token-by-token scoring
  const tokens = lower.split(/[\s,/()\-&+]+/).filter((w) => w.length > 2);
  const scores: Record<FoodColor, number> = { green: 0, yellow: 0, orange: 0 };
  let bestMatch = "";

  for (const token of tokens) {
    if (FOOD_COLOR_MAP[token]) {
      scores[FOOD_COLOR_MAP[token]]++;
      if (!bestMatch) bestMatch = token;
    }
  }

  const totalScore = scores.green + scores.yellow + scores.orange;
  if (totalScore === 0) return null;

  const maxScore = Math.max(scores.green, scores.yellow, scores.orange);
  // Tiebreak: orange > yellow > green (safer to warn about)
  let color: FoodColor;
  if (scores.orange === maxScore) color = "orange";
  else if (scores.yellow === maxScore) color = "yellow";
  else color = "green";

  return {
    color,
    confidence: totalScore >= 2 ? "high" : "medium",
    matchedOn: bestMatch,
  };
}

export function getDetectionReason(result: DetectionResult): string {
  return `Matched "${result.matchedOn}"`;
}
