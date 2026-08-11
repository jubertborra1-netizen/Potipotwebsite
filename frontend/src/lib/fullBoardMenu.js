// Full Board Meals — group / team-building package inclusions.
// Shared between the Team Building checkout (Step 2) and the /menu page.

export const FULL_BOARD_MENU = {
  breakfast: {
    title: 'Breakfast',
    note: "c/o Potipot — chef's selection, freshly prepared each morning.",
  },
  vegetables: {
    title: 'Vegetables',
    kicker: 'Choose 1',
    items: [
      'Chopsuey',
      'Ensaladang Talong',
      'Guisadong Sayote',
      'Pinakbet',
      'Ginataang Gulay',
      'Guisadong Monggo',
      'Adobong Kangkong',
    ],
  },
  pork: {
    title: 'Pork Entrée',
    kicker: 'Choose 1',
    items: [
      'Sinigang na Baboy',
      'Pork Nilaga',
      'Binagoongang Baboy',
      'Inihaw na Liempo',
    ],
  },
  chickenFish: {
    title: 'Chicken or Fish',
    kicker: 'Choose 1',
    items: [
      'Pork or Chicken Adobo',
      'Tinolang Manok',
      'Grilled Fish — Fresh Catch',
      'Sweet and Sour Fish Fillet',
      'Chicken Inasal',
      'Fried Chicken',
    ],
  },
  dessert: {
    title: 'Dessert',
    kicker: 'Choose 1',
    items: ['Fruit Salad', 'Fresh Fruits', 'Buko Pandan', 'Macaroni Salad'],
  },
  beefSeafood: {
    title: 'Beef or Seafood Upgrade',
    kicker: 'Choose 1',
    note: 'Optional · +₱120/head',
    items: [
      'Beef Stir Fry',
      'Kalderetang Baka',
      'Karekare',
      'Bistek Tagalog',
      'Inihaw na Pusit',
      'Buttered Shrimp',
      'Nilasing na Hipon',
      'Sinigang na Hipon',
    ],
  },
};

// Serving-arrangement rules
export const SERVING_RULES = [
  {
    threshold: '40 pax & below',
    style: 'Plated breakfast; platter sharing for lunch & dinner.',
  },
  {
    threshold: 'Above 40 pax',
    style: 'Managed buffet style for all meals.',
  },
];
