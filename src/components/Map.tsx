import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { money } from "../api";
import type { Coordinates, Place } from "../types";
export function FoodMap({
  places = [],
  center,
  selected,
  onSelect,
  onPoint,
  pin,
  picker = false,
  showSearchMarker = true,
}: {
  places?: Place[];
  center: Coordinates;
  selected?: string;
  onSelect?: (id: string) => void;
  onPoint?: (point: Coordinates) => void;
  pin?: Coordinates;
  picker?: boolean;
  showSearchMarker?: boolean;
}) {
  const container = useRef<HTMLDivElement>(null),
    map = useRef<L.Map | null>(null),
    markers = useRef<L.LayerGroup | null>(null),
    user = useRef<L.CircleMarker | null>(null),
    pointHandler = useRef(onPoint),
    [tileError, setTileError] = useState(false);
  pointHandler.current = onPoint;
  useEffect(() => {
    if (!container.current) return;
    const instance = L.map(container.current, {
      center: [center.lat, center.lng],
      zoom: 14,
      scrollWheelZoom: false,
    });
    map.current = instance;
    L.tileLayer(
      import.meta.env.VITE_MAP_TILE_URL ||
        "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        attribution:
          import.meta.env.VITE_MAP_ATTRIBUTION ||
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      },
    )
      .on("tileerror", () => setTileError(true))
      .addTo(instance);
    markers.current = L.layerGroup().addTo(instance);
    if (showSearchMarker) user.current = L.circleMarker([center.lat, center.lng], {
      radius: 8,
      color: "#FEF3E2",
      weight: 3,
      fillColor: "#D4621A",
      fillOpacity: 1,
    })
      .addTo(instance)
      .bindTooltip("Your search location");
    instance.on("click", (e) =>
      pointHandler.current?.({ lat: e.latlng.lat, lng: e.latlng.lng }),
    );
    const observer = new ResizeObserver(() => instance.invalidateSize());
    observer.observe(container.current);
    return () => {
      observer.disconnect();
      instance.remove();
      map.current = null;
    };
    // The map is created once; location and pins update independently below.
  }, []);
  useEffect(() => {
    map.current?.setView([center.lat, center.lng], 14);
    user.current?.setLatLng([center.lat, center.lng]);
  }, [center.lat, center.lng]);
  useEffect(() => {
    if (!markers.current) return;
    markers.current.clearLayers();
    if (pin) L.marker([pin.lat, pin.lng], {
      title: "Business location",
      icon: L.divIcon({ className: "price-pin active", html: "Here", iconSize: [76, 36], iconAnchor: [38, 36] }),
    }).addTo(markers.current);
    for (const p of places) {
      if (p.lat == null || p.lng == null) continue;
      const marker = L.marker([p.lat, p.lng], {
        title: p.editorial ? `${p.dish} area` : p.name,
        keyboard: true,
        zIndexOffset: selected === p.id ? 100 : 0,
        icon: L.divIcon({
          className: `price-pin ${selected === p.id ? "active" : ""}`,
          html: p.editorial ? "Area" : p.price != null ? money(p.price) : "Place",
          iconSize: [76, 36],
          iconAnchor: [38, 36],
        }),
      });
      marker.on("click", () => onSelect?.(p.id));
      marker.addTo(markers.current);
    }
  }, [places, selected, onSelect, pin]);
  return (
    <div className="map-shell">
      <div
        ref={container}
        className="food-map"
        role="region"
        aria-label={picker ? "Set your business location on OpenStreetMap" : "Food locations on OpenStreetMap"}
      />
      {tileError && (
        <div className="map-notice" role="status">
          {picker ? "Cannot load the map. Use your location or enter coordinates." : "Map tiles could not load. Your food list is still available."}
        </div>
      )}
      <div className="map-tip">
        {picker ? "Click or tap to set your business pin. Zoom in for accuracy."
          : onSelect ? "Select a pin to see the food. You can move the search point by clicking the map."
          : "Zoom in to explore the area."}
      </div>
    </div>
  );
}
