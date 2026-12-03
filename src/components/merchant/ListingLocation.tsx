import { lazy, Suspense, useState } from "react";
import { LocateFixed, MapPin } from "lucide-react";
import { cities } from "../../context";
import type { Coordinates } from "../../types";
import { Field, Loading } from "../ui";

const Map = lazy(() => import("../Map").then(({ FoodMap }) => ({ default: FoodMap })));

export function ListingLocation({ city, lat, lng, onChange }: {
  city: string;
  lat: number | null;
  lng: number | null;
  onChange: (lat: number | null, lng: number | null) => void;
}) {
  const [mapOpen, setMapOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");
  const pin = lat != null && lng != null && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
    ? { lat, lng } : undefined;
  const cityName = Object.keys(cities).find((name) => name.toLowerCase() === city.trim().toLowerCase());

  function setPoint(point: Coordinates) {
    setLocationError("");
    onChange(Number(point.lat.toFixed(6)), Number(point.lng.toFixed(6)));
  }

  function locate() {
    if (!navigator.geolocation) {
      setLocationError("Location is unavailable. Set your pin on the map.");
      return;
    }
    setLocating(true);
    setLocationError("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        setPoint({ lat: coords.latitude, lng: coords.longitude });
        setMapOpen(true);
      },
      (error) => {
        setLocating(false);
        setLocationError(error.code === 1
          ? "Location access is off. Allow access in your browser or set a pin on the map."
          : "Cannot find your location. Try again or set a pin on the map.");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  }

  return (
    <fieldset className="listing-location">
      <legend>Business location</legend>
      <p>Set the pin at your entrance. Customers can use it for directions.</p>
      <div className="button-row">
        <button type="button" className="btn secondary" onClick={locate} disabled={locating}>
          <LocateFixed size={17} /> {locating ? "Finding your location…" : "Use my location"}
        </button>
        <button type="button" className="btn secondary" onClick={() => setMapOpen(!mapOpen)} aria-expanded={mapOpen}>
          <MapPin size={17} /> {mapOpen ? "Hide map" : pin ? "Check pin on map" : "Set pin on map"}
        </button>
      </div>
      {locationError && <p className="form-error" role="alert">{locationError}</p>}
      {mapOpen && <Suspense fallback={<Loading message="Opening the location map…" />}>
        <Map center={pin ?? cities[cityName ?? "Kuala Lumpur"]} pin={pin} onPoint={setPoint} picker showSearchMarker={false} />
      </Suspense>}
      <p className="muted" role="status">{pin ? `Pin set at ${pin.lat}, ${pin.lng}.` : "Set a pin before you submit the listing."}</p>
      <details>
        <summary>Enter coordinates</summary>
        <div className="form-grid">
          <Field label="Latitude">
            <input type="number" step="any" min="-90" max="90" value={lat ?? ""}
              onChange={(e) => onChange(e.target.value ? e.target.valueAsNumber : null, lng)} />
          </Field>
          <Field label="Longitude">
            <input type="number" step="any" min="-180" max="180" value={lng ?? ""}
              onChange={(e) => onChange(lat, e.target.value ? e.target.valueAsNumber : null)} />
          </Field>
        </div>
      </details>
    </fieldset>
  );
}
