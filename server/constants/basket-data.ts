const nutritionDetails = {
  description: 'per 250ml serving (diluted) Typical Values',
  nutritionData: [
    {
      title: 'Energy',
      value1: '16kJ',
      value2: '4kcal',
      percentage: '<1%',
      isEnergy: true,
    },
    {
      title: 'Fat',
      value1: '<0.5g',
      value2: 'Low',
      percentage: '<1%',
    },
    {
      title: 'Saturates',
      value1: '<0.1g',
      value2: 'Low',
      percentage: '<1%',
    },
    {
      title: 'Sugars',
      value1: '<0.5g',
      value2: 'Low',
      percentage: '1%',
    },
    {
      title: 'Salt',
      value1: '<0.05g',
      value2: 'Low',
      percentage: '1%',
    },
  ],
}

const mockBasketItems = [
  {
    id: 123,
    title: 'Eco Orange Squash 1L (V)',
    description: 'Concentrate orange squash with 30% fruit from concentrate and puree with sweeteners',
    image: '/assets/images/products/placeholder.svg',
    ingredients:
      'Water, Orange Fruit from Concentrate (20%), Acid (Citric Acid), Acidity Regulator (Sodium Citrate),' +
      ' Natural Orange Flavouring with other Natural Flavourings, Sweeteners (Acesulfame K, Sucralose), ' +
      'Stabilisers (Cellulose Gum, Sucrose Acetate Isobutyrate), Preservatives (Potassium Sorbate, ' +
      'Sodium Metabisulphite), Emulsifier (Glycerol Esters of Wood Rosins), Natural Colour (Carotenes)',
    allergens: 'No allergens',
    nutritionDetails,
    quantity: 1,
    price: '0.70',
    totalPrice: '0.70',
  },
  {
    id: 245,
    name: 'Apple Juice 1L',
    ingredients: 'No Ingredient ',
    description: 'Pressed apple juice from concentrate',
    image: '/assets/images/products/placeholder.svg',
    allergens: 'No Ingredient ',
    nutritionDetails,
    quantity: 2,
    price: '1.20',
    totalPrice: '2.40',
  },
]

export default mockBasketItems
