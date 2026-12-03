import { useSearchParams } from "react-router-dom";
import { ArrowUpRight, MapPin, Search } from "lucide-react";
import { mediaUrl } from "../api";
import { Empty } from "../components/ui";
import {
  findSabahFoods,
  sabahCategories,
  sabahMarkets,
  sabahSources,
} from "../sabah-foods";
import "../sabah.css";

const mapSearch = (place: string) =>
  "https://www.openstreetmap.org/search?query=" +
  encodeURIComponent(`${place}, Sabah`);

export default function SabahFoods() {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") || "";
  const category = sabahCategories.find(
    (item) => item === params.get("category"),
  );
  const foods = findSabahFoods(query, category);
  const filter = (name: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true });
  };

  return (
    <div className="container sabah-guide">
      <section className="sabah-intro">
        <div>
          <h1>Sabah food guide</h1>
          <p>
            From leaf wrapped rice in Penampang to coconut pudding in Salut.
            Find out what to order and where to look for it.
          </p>
          <a className="btn secondary" href="#sabah-dishes">
            Browse dishes
          </a>
        </div>
        <figure>
          <img
            src={mediaUrl("/assets/tuaran-mee-sabah.jpg")}
            alt="A plate of golden Tuaran noodles"
            width="960"
            height="640"
            fetchPriority="high"
          />
          <figcaption>
            Tuaran Mee ·{" "}
            <a
              href="https://commons.wikimedia.org/wiki/File:Tuaran_Sabah_TuaranMee-3.jpg"
              target="_blank"
              rel="noreferrer"
            >
              Photo by CEphoto, Uwe Aranas
            </a>{" "}
            /{" "}
            <a
              href="https://creativecommons.org/licenses/by-sa/3.0/"
              target="_blank"
              rel="noreferrer"
            >
              CC BY-SA 3.0
            </a>
          </figcaption>
        </figure>
      </section>

      <section id="sabah-dishes" aria-labelledby="sabah-dishes-title">
        <h2 id="sabah-dishes-title">What to try</h2>
        <div className="sabah-filters">
          <label className="search-bar" role="search">
            <Search size={20} aria-hidden="true" />
            <input
              type="search"
              aria-label="Search Sabah dishes"
              placeholder="Search dishes or towns"
              value={query}
              onChange={(e) => filter("q", e.target.value)}
            />
          </label>
          <div className="tabs" aria-label="Food categories">
            {["All", ...sabahCategories].map((item) => (
              <button
                key={item}
                type="button"
                className={(category || "All") === item ? "active" : ""}
                aria-pressed={(category || "All") === item}
                onClick={() => filter("category", item === "All" ? "" : item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
        <p className="sabah-result-count" role="status">
          {foods.length} {foods.length === 1 ? "dish" : "dishes"}
        </p>
        {!foods.length ? (
          <Empty title="No matching dishes">
            Try another dish, town or category.
          </Empty>
        ) : (
          <ul className="sabah-dishes">
            {foods.map((food) => {
              const source = sabahSources[food.source];
              return (
                <li key={food.name}>
                  <article>
                    <p className="sabah-place">
                      <MapPin size={15} aria-hidden="true" />
                      {food.area}
                    </p>
                    <h3>{food.name}</h3>
                    <p>{food.description}</p>
                    {!!food.tryAt?.length && (
                      <div className="sabah-venues">
                        <strong>Where to look</strong>
                        {food.tryAt.map((venue) => (
                          <a
                            key={venue}
                            href={mapSearch(venue)}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {venue}
                            <ArrowUpRight size={14} aria-hidden="true" />
                          </a>
                        ))}
                      </div>
                    )}
                    <a
                      className="sabah-source"
                      href={source.url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Source for ${food.name}: ${source.title}`}
                    >
                      Sabah Tourism Board{" "}
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </a>
                  </article>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="sabah-markets" aria-labelledby="sabah-markets-title">
        <div>
          <h2 id="sabah-markets-title">Visit a tamu</h2>
          <p>
            Sabah’s weekly markets are a good place to look for local kuih,
            produce and prepared dishes. Check market days and ask venues what
            is available before you go.
          </p>
          <div className="chips">
            {sabahMarkets.map((market) => (
              <a
                className="chip"
                key={market}
                href={mapSearch(market)}
                target="_blank"
                rel="noreferrer"
              >
                {market}
                <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            ))}
          </div>
          <a
            className="text-link"
            href={sabahSources.markets.url}
            target="_blank"
            rel="noreferrer"
          >
            See market days <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </div>
        <figure>
          <img
            src={mediaUrl("/assets/hinava-sabah.jpg")}
            alt="Sabah hinava with slivers of fish and fresh garnishes"
            width="1024"
            height="576"
            loading="lazy"
            decoding="async"
          />
          <figcaption>
            Hinava ·{" "}
            <a
              href="https://commons.wikimedia.org/wiki/File:Hinava_Sabah.jpg"
              target="_blank"
              rel="noreferrer"
            >
              Terencetulus
            </a>{" "}
            /{" "}
            <a
              href="https://creativecommons.org/licenses/by-sa/4.0/"
              target="_blank"
              rel="noreferrer"
            >
              CC BY-SA 4.0
            </a>
          </figcaption>
        </figure>
      </section>
    </div>
  );
}
