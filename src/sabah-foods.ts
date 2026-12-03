export const sabahSources = {
  traditional: {
    title: "Traditional Sabah food",
    url: "https://sabahtourism.com/article/gastronomical-adventure-with-sabahs-traditional-food/",
  },
  trails: {
    title: "Food trails in Sabah",
    url: "https://sabahtourism.com/article/food-trails-in-sabah/",
  },
  delicacies: {
    title: "What to eat in Sabah",
    url: "https://sabahtourism.com/what-to-eat/",
  },
  heritage: {
    title: "Traditional dishes and festivals",
    url: "https://sabahtourism.com/article/rediscovering-sabah-malaysian-borneo-in-2023/",
  },
  noodles: {
    title: "Sabah’s regional food guide (Japanese)",
    url: "https://japan.sabahtourism.com/2026/10/08/【ボルネオ島グルメ】サバ州政府観光局がガチで推す！サバ州各地の絶対に外せない美味しいご飯まとめ/",
  },
  tuaran: {
    title: "Tuaran district guide",
    url: "https://sabahtourism.com/rural/district/tuaran/",
  },
  snacks: {
    title: "Sabah snacks (Japanese)",
    url: "https://japan.sabahtourism.com/2022/05/22/サバ州の「ご当地」お菓子を食べてみよう！！/",
  },
  pinjaram: {
    title: "Kuih pinjaram in Sabah",
    url: "https://sabahtourism.com/article/netizen-shares-sweet-experience-with-a-generous-makcik-selling-kuih-pinjaram-in-sabah/",
  },
  tenom: {
    title: "Tenom Coffee Valley",
    url: "https://sabahtourism.com/destination/tenom-coffee-valley/",
  },
  markets: {
    title: "Sabah’s tamu markets",
    url: "https://sabahtourism.com/activity/tamu-weekly-market-in-sabah/",
  },
  sandakan: {
    title: "Sandakan: A Timeless Destination",
    url: "https://www.youtube.com/watch?v=XuIPBsoYIsU",
  },
} as const;

export const sabahCategories = [
  "Traditional dishes",
  "Noodles and rice",
  "Street food",
  "Snacks and drinks",
] as const;
type Category = (typeof sabahCategories)[number];

export type SabahFood = {
  name: string;
  category: Category;
  area: string;
  description: string;
  source: keyof typeof sabahSources;
  aliases?: string;
  tryAt?: string[];
};

// Place names are leads from the linked tourism guide. Availability changes by venue and season.
export const sabahFoods: SabahFood[] = [
  {
    name: "Hinava",
    category: "Traditional dishes",
    area: "Penampang",
    description:
      "Raw fish dressed with lime, ginger, shallot and chilli. Often served with rice and other traditional sides.",
    source: "traditional",
    tryAt: ["My Native Sabah, Hotel No. 5", "Housia Cafe, Pavilion Bundusan"],
  },
  {
    name: "Linopot",
    category: "Traditional dishes",
    area: "Penampang and Kota Kinabalu",
    description:
      "Rice packed into a leaf parcel, sometimes mixed with yam or sweet potato. It makes a good base for fish, sambal and pickles.",
    source: "traditional",
    aliases: "linongot",
    tryAt: ["My Happy Meals, Penampang", "Little Sulap, Kota Kinabalu"],
  },
  {
    name: "Pinasakan",
    category: "Traditional dishes",
    area: "Penampang",
    description:
      "Basung fish simmered with turmeric and a sour fruit such as takob-akob, then served with rice or ambuyat.",
    source: "traditional",
    aliases: "pinasakan sada basungan",
    tryAt: ["My Native Sabah, Hotel No. 5"],
  },
  {
    name: "Tuhau",
    category: "Traditional dishes",
    area: "Penampang",
    description:
      "A sharp, aromatic wild ginger relish. Try a small serving with rice to get its distinct flavour.",
    source: "traditional",
    tryAt: ["Housia Cafe, Pavilion Bundusan"],
  },
  {
    name: "Bambangan",
    category: "Traditional dishes",
    area: "Penampang",
    description:
      "A wild mango often served pickled. Its sourness cuts through richer sides in a Sabah rice set.",
    source: "traditional",
    tryAt: ["Housia Cafe, Pavilion Bundusan"],
  },
  {
    name: "Ambuyat",
    category: "Traditional dishes",
    area: "Kota Kinabalu and Penampang",
    description:
      "A smooth, sticky sago starch dish that takes its flavour from the dips and sides served with it.",
    source: "traditional",
    aliases: "ombuyat",
    tryAt: ["Little Sulap, Kota Kinabalu", "My Native Sabah, Hotel No. 5"],
  },
  {
    name: "Losun",
    category: "Traditional dishes",
    area: "Penampang",
    description:
      "Wild spring onion, often stir fried with torch ginger and other aromatics. Some versions contain anchovies.",
    source: "traditional",
    tryAt: ["Housia Cafe, Pavilion Bundusan"],
  },
  {
    name: "Bosou",
    category: "Traditional dishes",
    area: "Sabah",
    description:
      "A traditional fermented preserve. Recipes vary, and it is usually eaten in a small portion alongside rice.",
    source: "heritage",
    aliases: "bosou preserved food",
  },
  {
    name: "Butod",
    category: "Traditional dishes",
    area: "Kota Kinabalu and Penampang",
    description:
      "Sago palm grubs, a traditional delicacy. Fried butod is one of the preparations found in Sabah.",
    source: "traditional",
    tryAt: ["My Native Sabah, Hotel No. 5"],
  },
  {
    name: "Kelupis",
    category: "Traditional dishes",
    area: "Kota Kinabalu",
    description:
      "A steamed leaf parcel of glutinous rice. Look for it alongside traditional sides or in a Sabah set meal.",
    source: "traditional",
    aliases: "kulupis",
    tryAt: ["Little Sulap, Kota Kinabalu"],
  },
  {
    name: "Tuaran Mee",
    category: "Noodles and rice",
    area: "Tuaran",
    description:
      "Springy egg noodles fried over high heat. Toppings vary, and some traditional versions include roast pork.",
    source: "noodles",
    aliases: "mee tuaran fried noodles",
    tryAt: ["Tuaran town coffee shops"],
  },
  {
    name: "Ngiu Chap",
    category: "Noodles and rice",
    area: "Kota Kinabalu and Menggatal",
    description:
      "Beef noodles with a slow cooked broth and a mix of cuts. Ask which cuts come in the bowl if you prefer to skip offal.",
    source: "trails",
    aliases: "beef noodle soup ngiu chap mee",
    tryAt: ["Kah Hiong Ngiu Chap", "Nyuk Pau Menggatal Ngiu Chap"],
  },
  {
    name: "Sabah fish noodles",
    category: "Noodles and rice",
    area: "Kota Kinabalu and Sandakan",
    description:
      "Fish and noodles in broth or served kon lau with soup on the side. Tomato and pickled mustard greens are two common broth choices.",
    source: "trails",
    aliases: "mee sup ikan fish noodle ham choy",
    tryAt: ["Fatt Kee Seafood Restaurant", "Big Three Fish Noodles, Sandakan"],
  },
  {
    name: "Sang Nyuk Mee",
    category: "Noodles and rice",
    area: "Kota Kinabalu",
    description:
      "Dry noodles tossed in dark sauce with a bowl of pork soup on the side. Usually made with pork slices and sometimes offal.",
    source: "noodles",
    aliases: "san nyuk mien pork noodles",
  },
  {
    name: "Beaufort Mee",
    category: "Noodles and rice",
    area: "Beaufort",
    description:
      "A local noodle dish associated with Beaufort. Look for it at local coffee shops and ask about the toppings.",
    source: "delicacies",
    aliases: "mee beaufort",
  },
  {
    name: "Nasi Kuning",
    category: "Noodles and rice",
    area: "Tawau and Sandakan",
    description:
      "Turmeric rice served with sambal and sides such as fish, chicken or egg. A familiar breakfast on Sabah’s east coast.",
    source: "trails",
    aliases: "yellow rice kunyit",
    tryAt: [
      "Restaurant Haji Tamrin, Tawau",
      "Sri Rimbawan Restaurant, Sandakan",
    ],
  },
  {
    name: "Lokan Bakar",
    category: "Street food",
    area: "Salut, Tuaran",
    description:
      "Charcoal grilled clams, served with lime and dipping sauce. Look for the roadside stalls along Jalan Sulaman.",
    source: "trails",
    aliases: "lokan panggang grilled clams",
    tryAt: ["Jalan Sulaman stalls, Salut"],
  },
  {
    name: "Jagung Bakar",
    category: "Street food",
    area: "Kampung Mengaris",
    description:
      "Corn grilled over a wood fire. Stalls along the Kota Belud–Kudat road sell sweet corn and the chewier jagung pulut.",
    source: "trails",
    aliases: "grilled corn kota belud kudat",
    tryAt: ["Kampung Mengaris roadside stalls"],
  },
  {
    name: "Grilled chicken wings",
    category: "Street food",
    area: "Kundasang",
    description:
      "Marinated chicken wings cooked over the grill. A warm snack to try at the Kundasang highland stalls.",
    source: "trails",
    aliases: "sayap ayam bakar bbq wings",
    tryAt: [
      "Ayam Madu Wak Ali, Kundasang",
      "Grill Chicken Wing Kundasang Café",
    ],
  },
  {
    name: "Kelapa Bakar",
    category: "Street food",
    area: "Salut, Tuaran",
    description:
      "A whole coconut roasted until its shell blackens. The warm drink inside takes on a smoky aroma.",
    source: "trails",
    aliases: "roasted coconut",
    tryAt: ["Jalan Sulaman stalls, Salut"],
  },
  {
    name: "UFO tart",
    category: "Snacks and drinks",
    area: "Sandakan",
    description:
      "A small round sponge with custard and a mound of meringue. Look for it at Sandakan bakeries.",
    source: "sandakan",
    aliases: "sandakan tart cow dung tart custard meringue",
  },
  {
    name: "Kuih Cincin",
    category: "Snacks and drinks",
    area: "Sabah",
    description:
      "Crisp sweet fritters shaped like rings or small flowers. Some makers use gula Melaka for a deeper caramel flavour.",
    source: "snacks",
    aliases: "ring snack traditional biscuit",
  },
  {
    name: "Kuih Pinjaram",
    category: "Snacks and drinks",
    area: "Tamparuli and other Sabah towns",
    description:
      "A round fried kuih with a raised centre and thin edges, often sold for breakfast or tea.",
    source: "pinjaram",
    aliases: "penjaram penyaram kuih ufo",
  },
  {
    name: "Hinompuka",
    category: "Snacks and drinks",
    area: "Sabah",
    description:
      "A steamed glutinous rice cake sometimes found at cultural gatherings.",
    source: "heritage",
    aliases: "steamed glutinous rice cake",
  },
  {
    name: "Amplang",
    category: "Snacks and drinks",
    area: "Sabah",
    description:
      "A crisp fish cracker sold as a snack. Look for packets at markets and shops that carry local products.",
    source: "delicacies",
    aliases: "fish crackers keropok",
  },
  {
    name: "Coconut pudding",
    category: "Snacks and drinks",
    area: "Salut, Tuaran",
    description:
      "Chilled coconut pudding sometimes served inside the shell. A common pairing with lokan bakar at Salut stalls.",
    source: "trails",
    aliases: "puding kelapa",
    tryAt: ["Jalan Sulaman stalls, Salut"],
  },
  {
    name: "Tenom coffee",
    category: "Snacks and drinks",
    area: "Tenom",
    description:
      "Coffee associated with the inland town of Tenom. Try a cup in town alongside a local snack.",
    source: "tenom",
    aliases: "kopi tenom",
    tryAt: ["Tenom Coffee Valley"],
  },
];

export const sabahMarkets = [
  "Tamu Donggongon, Penampang",
  "Tamu Tamparuli",
  "Tamu Kota Belud",
  "Tamu Tuaran",
];

export function findSabahFoods(query: string, category?: Category) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return sabahFoods.filter((food) => {
    if (category && food.category !== category) return false;
    const text = [
      "Sabah Sabahan",
      food.name,
      food.area,
      food.description,
      food.category,
      food.aliases,
      ...(food.tryAt || []),
    ]
      .join(" ")
      .toLowerCase();
    return words.every((word) => text.includes(word));
  });
}
