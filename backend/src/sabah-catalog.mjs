import data from "./sabah-foods.json" with { type: "json" };
import areas from "./sabah-areas.json" with { type: "json" };

const photos = {
  Hinava: "/assets/hinava-sabah.jpg",
  "Tuaran Mee": "/assets/tuaran-mee-sabah.jpg",
};

export const sabahPlaces = data.foods.map((food) => {
  const city = food.area.replace(/^Salut, /, "").split(" and ")[0];
  const center = areas[city];
  return {
    id: "sabah-food-" + food.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    name: food.tryAt?.[0] ?? food.area,
    dish: food.name,
    description: food.description,
    address: `${food.area === "Sabah" ? "Sabah" : `${food.area}, Sabah`}, Malaysia`,
    area: food.area,
    city,
    cuisine: "Sabahan",
    tags: food.category === "Snacks and drinks" && !/coffee|amplang/i.test(food.name)
      ? [food.category, "Sweet treats"] : [food.category],
    price: null,
    lat: center?.lat ?? null,
    lng: center?.lng ?? null,
    image: photos[food.name] ?? "",
    rating: 0,
    opensAt: "",
    closesAt: "",
    ownerId: "",
    status: "approved",
    createdAt: "2026-12-04T00:00:00.000Z",
    acceptingOrders: false,
    editorial: {
      publisher: "Sabah Tourism Board",
      source: data.sources[food.source],
      aliases: food.aliases ?? "",
      venues: food.tryAt ?? [],
    },
  };
});
