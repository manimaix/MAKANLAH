import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  ArrowDownToLine,
  ArrowRight,
  BellRing,
  Banknote,
  BookOpen,
  Check,
  ChefHat,
  ChevronDown,
  CircleHelp,
  ClipboardList,
  Clock3,
  ExternalLink,
  LayoutGrid,
  List,
  LogOut,
  Menu,
  MoreHorizontal,
  Plus,
  Printer,
  QrCode,
  ReceiptText,
  RefreshCw,
  Search,
  Settings2,
  SlidersHorizontal,
  Store,
  TableProperties,
  TrendingUp,
  Users,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { api, mediaUrl, money, send, useApi } from "../api";
import { useAuth, useToast } from "../context";
import {
  Avatar,
  Drawer,
  Empty,
  ErrorState,
  Field,
  Loading,
} from "../components/ui";
import { ListingEditor } from "./Merchant";
import { DishEditor } from "../components/merchant/DishEditor";
import { Cashier, type PaymentResult } from "../components/merchant/Cashier";
import { QRArtwork, TableQR } from "../components/merchant/TableQR";
import {
  activeStatuses,
  ageLabel,
  nextLabel,
  nextStage,
  OrderTicket,
  orderStage,
  TicketItems,
} from "../components/merchant/OrderTicket";
import type {
  MenuItem,
  MerchantData,
  Order,
  OrderStatus,
  Place,
  Table,
} from "../types";
import "../merchant.css";
import { tableService } from "../../backend/shared/table-service.mjs";

const navigation = [
  { key: "orders", label: "Orders", icon: ClipboardList },
  { key: "kitchen", label: "Kitchen", icon: ChefHat },
  { key: "menu", label: "Menu", icon: BookOpen },
  { key: "tables", label: "Tables", icon: QrCode },
  { key: "cashier", label: "Cashier", icon: Banknote },
  { key: "sales", label: "Sales", icon: TrendingUp },
  { key: "settings", label: "Settings", icon: Settings2 },
];
const orderDay = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kuala_Lumpur",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
});
function inRange(o: Order, range: string, now: Date) {
  return (
    range === "all" ||
    (range === "today" && orderDay.format(new Date(o.createdAt)) === orderDay.format(now)) ||
    (range === "week" &&
      now.getTime() - new Date(o.createdAt).getTime() < 7 * 86400000)
  );
}
function OrderingSettings({
  place,
  onSaved,
}: {
  place: Place;
  onSaved: () => void;
}) {
  const [prep, setPrep] = useState(place.prepMinutes || 15),
    [message, setMessage] = useState(place.orderMessage || ""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const toast = useToast();
  return (
    <form
      className="m-settings-form"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
          await send(
            "/merchant/places/" + place.id + "/ordering",
            { prepMinutes: prep, orderMessage: message },
            "PATCH",
          );
          onSaved();
          toast("Ordering settings saved.");
        } catch (e) {
          setError((e as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2>Order settings</h2>
      <p>Set the preparation time and customer message.</p>
      <Field label="Preparation time (minutes)">
        <input
          type="number"
          min="1"
          max="120"
          required
          value={prep}
          onChange={(e) => setPrep(Number(e.target.value))}
        />
      </Field>
      <Field
        label="Customer message"
        hint="This message appears on the customer menu."
      >
        <textarea
          maxLength={300}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder=""
        />
      </Field>
      <div className="m-payment-explainer">
        <ReceiptText size={24} />
        <div>
          <strong>Pay at the counter</strong>
          <p>Record payment after the customer pays.</p>
        </div>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button className="btn" disabled={busy}>
        {busy ? "Saving…" : "Save ordering settings"}
      </button>
    </form>
  );
}

export default function MerchantWorkspace() {
  const auth = useAuth(),
    toast = useToast(),
    [params, setParams] = useSearchParams(),
    { data, setData, error, loading, reload } =
      useApi<MerchantData>("/merchant");
  const { key: locationKey } = useLocation();
  const [tabRequest, setTabRequest] = useState<{ from: string; view: string; orderId?: string }>();
  useEffect(() => {
    setTabRequest((request) => request?.from === locationKey ? request : undefined);
  }, [locationKey]);
  const pendingTab = tabRequest?.from === locationKey ? tabRequest : undefined;
  const requestedView = pendingTab?.view ?? params.get("view");
  const view = navigation.some((n) => n.key === requestedView)
    ? requestedView
    : "orders";
  const [placeId, setPlaceId] = useState(""),
    [query, setQuery] = useState(""),
    [category, setCategory] = useState("All items"),
    [range, setRange] = useState("all"),
    [statusFilter, setStatusFilter] = useState("active"),
    [board, setBoard] = useState(
      () => !window.matchMedia("(max-width: 700px)").matches,
    ),
    [sidebar, setSidebar] = useState(false),
    [mobile, setMobile] = useState(
      () => window.matchMedia("(max-width: 700px)").matches,
    ),
    [focus, setFocus] = useState(false),
    [busy, setBusy] = useState(false),
    [sound, setSound] = useState(false),
    [selectedOrder, setSelectedOrder] = useState<Order | null>(null),
    [selectedTable, setSelectedTable] = useState<Table | null>(null),
    [dishEditor, setDishEditor] = useState<MenuItem | "new" | null>(null),
    [listing, setListing] = useState<Place | "new" | null>(null),
    [tableForm, setTableForm] = useState(false),
    [tableCount, setTableCount] = useState(1),
    [tableStart, setTableStart] = useState(1),
    [tableArea, setTableArea] = useState("Main dining"),
    [tableSeats, setTableSeats] = useState(2),
    [formError, setFormError] = useState(""),
    [printing, setPrinting] = useState(false),
    [printReady, setPrintReady] = useState(0),
    [lastSync, setLastSync] = useState<number | null>(null);
  const origin = window.location.origin;
  const audio = useRef<AudioContext | null>(null),
    seen = useRef<Set<string> | null>(null),
    sidebarRef = useRef<HTMLElement>(null),
    menuToggleRef = useRef<HTMLButtonElement>(null);
  const printed = useRef(false);
  useEffect(() => {
    if (data) setLastSync(Date.now());
  }, [data]);
  useEffect(() => {
    if (
      printing &&
      !printed.current &&
      printReady > 0 &&
      printReady ===
        data?.tables.filter((t) => t.placeId === placeId && t.active).length
    ) {
      printed.current = true;
      requestAnimationFrame(() => window.print());
    }
  }, [printing, printReady, data, placeId]);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 700px)");
    const update = () => {
      setMobile(query.matches);
      if (!query.matches) setSidebar(false);
    };
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (!mobile || !sidebar || !sidebarRef.current) return;
    const panel = sidebarRef.current;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const controls = () =>
      Array.from(
        panel.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), select:not([disabled]), [tabindex="0"]',
        ),
      ).filter((element) => element.getClientRects().length > 0);
    panel
      .querySelector<HTMLButtonElement>(
        'button[aria-label="Close workspace menu"]',
      )
      ?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setSidebar(false);
      } else if (event.key === "Tab") {
        const items = controls(),
          first = items[0],
          last = items.at(-1);
        if (!first || !last) {
          event.preventDefault();
          panel.focus();
        } else if (
          event.shiftKey &&
          (document.activeElement === first ||
            !panel.contains(document.activeElement))
        ) {
          event.preventDefault();
          last.focus();
        } else if (
          !event.shiftKey &&
          (document.activeElement === last ||
            !panel.contains(document.activeElement))
        ) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = oldOverflow;
      menuToggleRef.current?.focus();
    };
  }, [mobile, sidebar]);
  useEffect(() => {
    if (data?.places.length && !data.places.some((p) => p.id === placeId))
      setPlaceId(data.places[0].id);
  }, [data, placeId]);
  useEffect(() => {
    if (loading) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      clearTimeout(timer);
      if (!document.hidden) timer = setTimeout(reload, 7000);
    };
    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [loading, reload]);
  useEffect(() => {
    if (!data) return;
    const incoming = data.orders.filter(
      (o) => o.status === "new" && o.placeId === placeId,
    );
    if (
      seen.current &&
      incoming.some((o) => !seen.current!.has(o.id)) &&
      sound &&
      audio.current
    ) {
      const ctx = audio.current;
      const oscillator = ctx.createOscillator(),
        gain = ctx.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = 780;
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start();
      oscillator.stop(ctx.currentTime + 0.4);
      toast("New order received.");
    }
    seen.current = new Set(data.orders.map((o) => o.id));
  }, [data, placeId, sound, toast]);
  useEffect(() => {
    const stop = () => setPrinting(false);
    window.addEventListener("afterprint", stop);
    return () => {
      window.removeEventListener("afterprint", stop);
      audio.current?.close();
    };
  }, []);
  function navigate(value: string, orderId?: string) {
    if (value !== params.get("view") || (orderId ?? null) !== params.get("order") || pendingTab) {
      // Render the selected view while the router updates the shareable URL.
      setTabRequest({ from: locationKey, view: value, orderId });
      setParams({ view: value, ...(orderId ? { order: orderId } : {}) });
    }
    setRange(value === "sales" ? "today" : "all");
    setStatusFilter("active");
    setQuery("");
    setSidebar(false);
    setFocus(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  async function mutate(path: string, body: unknown, method = "PATCH") {
    setBusy(true);
    try {
      const result = await send<{
        order?: Order;
        place?: Place;
        table?: Table;
        tables?: Table[];
      }>(path, body, method);
      if (result.order) {
        setData((s) =>
          s
            ? {
                ...s,
                orders: s.orders.map((o) =>
                  o.id === result.order!.id ? result.order! : o,
                ),
              }
            : s,
        );
        setSelectedOrder((o) =>
          o?.id === result.order!.id ? result.order! : o,
        );
      }
      if (result.place)
        setData((s) =>
          s
            ? {
                ...s,
                places: s.places.map((p) =>
                  p.id === result.place!.id ? result.place! : p,
                ),
              }
            : s,
        );
      if (result.table)
        setData((s) =>
          s
            ? {
                ...s,
                tables: s.tables.map((t) =>
                  t.id === result.table!.id ? result.table! : t,
                ),
              }
            : s,
        );
      reload();
      return true;
    } catch (e) {
      toast((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }
  async function advance(order: Order, status: OrderStatus) {
    if (
      status === "cancelled" &&
      !confirm("Cancel this order? The customer will see the cancelled status.")
    )
      return;
    await mutate("/merchant/orders/" + order.id, { status });
  }
  function paymentChanged(result: PaymentResult) {
    setData((current) =>
      current
        ? {
            ...current,
            orders: current.orders.map(
              (order) =>
                result.orders.find((updated) => updated.id === order.id) ||
                order,
            ),
            payments: [
              result.payment,
              ...(current.payments || []).filter(
                (payment) => payment.id !== result.payment.id,
              ),
            ],
          }
        : current,
    );
    reload();
  }
  const { place, menus, tables, allOrders } = useMemo(() => ({
    place: data?.places.find((item) => item.id === placeId),
    menus: data?.menus.filter((item) => item.placeId === placeId) || [],
    tables: data?.tables.filter((item) => item.placeId === placeId) || [],
    allOrders: data?.orders.filter((item) => item.placeId === placeId && !item.sample) || [],
  }), [data, placeId]);

  const services = useMemo(() => {
    const result = new Map<string, ReturnType<typeof tableService<Order>>>();
    if (view !== "tables") return result;

    const byId = new Map<string, Order[]>();
    const byLabel = new Map<string, Order[]>();
    for (const order of allOrders) {
      const index = order.tableId ? byId : byLabel;
      const key = order.tableId || order.tableLabel;
      if (!key) continue;
      const list = index.get(key);
      if (list) list.push(order);
      else index.set(key, [order]);
    }
    for (const table of tables) {
      const orders = [...(byId.get(table.id) || []), ...(byLabel.get(table.label) || [])];
      result.set(table.id, tableService(table, orders));
    }
    return result;
  }, [allOrders, tables, view]);
  const { activeCount, newCount, prepItems } = useMemo(() => {
    let activeCount = 0;
    let newCount = 0;
    const prepItems = new Map<string, number>();
    for (const order of allOrders) {
      if (activeStatuses.includes(order.status)) activeCount++;
      if (order.status === "new") newCount++;
      if (order.status === "accepted" || order.status === "preparing") {
        for (const item of order.items) {
          prepItems.set(item.name, (prepItems.get(item.name) ?? 0) + item.quantity);
        }
      }
    }
    return { activeCount, newCount, prepItems };
  }, [allOrders]);
  const orderView = view === "orders" || view === "kitchen";
  const filteredOrders = useMemo(() => {
    if (!orderView) return [];
    const now = new Date();
    const term = query.toLowerCase();
    const labels = term ? new Map(tables.map((table) => [table.id, table.label])) : null;
    return allOrders.filter((o) =>
      inRange(o, range, now) &&
      (statusFilter === "all" ||
        (statusFilter === "active"
          ? activeStatuses.includes(o.status)
          : o.status === statusFilter)) &&
      (!term ||
        [
          o.customerName,
          o.tableLabel,
          (o.tableId && labels?.get(o.tableId)) || "",
          o.id,
          ...o.items.map((i) => i.name),
        ]
          .join(" ")
          .toLowerCase()
          .includes(term)),
    );
  }, [orderView, allOrders, query, range, statusFilter, tables]);
  const categories = view === "menu" ? Array.from(new Set(menus.map((m) => m.category))) : [];
  const filteredMenu = view === "menu" ? menus.filter(
    (m) =>
      (category === "All items" || m.category === category) &&
      (!query ||
        [m.name, m.description, m.category]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase())),
  ) : [];
  const now = new Date();
  const selectedRange = view === "sales" ? allOrders.filter((o) => inRange(o, range, now)) : [];
  const completed = selectedRange.filter((o) => o.status === "completed"),
    totalSales = completed.reduce((n, o) => n + o.totalCents, 0);
  const publicTable = tables.find((t) => t.active),
    open = place?.status === "approved" && place.acceptingOrders !== false;
  if (loading && !data)
    return (
      <div className="merchant-loading">
        <span className="logo">
          makanlah<span>.</span>
        </span>
        <Loading message="Loading your merchant workspace…" />
      </div>
    );
  if (error && !data) return <ErrorState message={error} retry={reload} />;
  if (!data) return null;
  return (
    <div
      className={`mpos ${sidebar ? "sidebar-open" : ""} ${focus ? "focus-kitchen" : ""}`}
    >
      <a
        href="#merchant-main"
        className="skip-link"
        inert={mobile && sidebar ? true : undefined}
      >
        Skip to merchant workspace
      </a>
      <aside
        className="mpos-sidebar"
        id="merchant-navigation"
        ref={sidebarRef}
        tabIndex={-1}
        role={mobile ? "dialog" : undefined}
        aria-label="Merchant navigation"
        aria-modal={mobile && sidebar ? true : undefined}
        aria-hidden={mobile && !sidebar ? true : undefined}
        inert={mobile && !sidebar ? true : undefined}
      >
        <div className="mpos-brand">
          <button type="button" className="logo" aria-label="Merchant workspace home" onClick={() => navigate("orders")}>
            makanlah<span>.</span>
          </button>
          <button
            className="round mobile-only"
            aria-label="Close workspace menu"
            onClick={() => setSidebar(false)}
          >
            <X size={20} />
          </button>
        </div>
        <label className="mpos-store-select">
          <span>Business</span>
          <select
            aria-label="Select business"
            value={placeId}
            onChange={(e) => {
              setPlaceId(e.target.value);
              seen.current = null;
            }}
          >
            {data.places.map((p) => (
              <option value={p.id} key={p.id}>
                {p.name}
              </option>
            ))}
            {!data.places.length && <option value="">No business</option>}
          </select>
        </label>
        <nav aria-label="Merchant workspace">
          {navigation.map((n) => (
            <button
              key={n.key}
              className={view === n.key ? "active" : ""}
              aria-current={view === n.key ? "page" : undefined}
              onClick={() => navigate(n.key)}
            >
              <n.icon size={19} />
              {n.label}
              {n.key === "orders" && activeCount > 0 && (
                <span className="nav-order-count">{activeCount}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="mpos-sidebar-bottom">
          <Link to="/discover" target="_blank" rel="noreferrer">
            <ExternalLink size={16} aria-hidden="true" />
            Open food discovery
          </Link>
          <button onClick={() => auth.logout()}>
            <LogOut size={16} />
            Sign out
          </button>
          <div className="merchant-account">
            <Avatar name={auth.user?.name} />
            <div>
              <strong>{auth.user?.name}</strong>
            </div>
          </div>
        </div>
      </aside>
      {sidebar && (
        <button
          className="sidebar-scrim"
          aria-label="Close workspace menu"
          aria-hidden="true"
          tabIndex={-1}
          onClick={() => setSidebar(false)}
        />
      )}
      <div className="mpos-body" inert={mobile && sidebar ? true : undefined}>
        <header className="mpos-topbar">
          <div className="mpos-topbar-store">
            <button
              className="round mpos-menu-toggle"
              ref={menuToggleRef}
              aria-label="Open workspace menu"
              aria-expanded={sidebar}
              aria-controls="merchant-navigation"
              onClick={() => setSidebar(true)}
            >
              <Menu size={21} />
            </button>
            {place && <img src={mediaUrl(place.image)} alt="" />}
            <div>
              <strong>{place?.name || "Business"}</strong>
              <small>
                {place?.area ? place.area + ", " : ""}
                {place?.city || "Select a business"}
              </small>
            </div>
          </div>
          <div className="mpos-top-actions">
            {place && (
              <button
                className={`ordering-status ${open ? "is-open" : ""}`}
                disabled={busy || place.status !== "approved"}
                onClick={() =>
                  mutate("/merchant/places/" + place.id + "/ordering", {
                    acceptingOrders: !open,
                  })
                }
              >
                <span />
                {place.status !== "approved"
                  ? "Awaiting approval"
                  : open
                    ? "Accepting orders"
                    : "Ordering paused"}
                <ChevronDown size={14} />
              </button>
            )}
            {publicTable ? (
              <Link
                className="text-link customer-preview"
                to={publicTable ? "/order/" + publicTable.token : "/discover"}
                target="_blank"
              >
                <ExternalLink size={15} />
                Open customer menu
              </Link>
            ) : (
              place && (
                <button
                  className="btn secondary"
                  onClick={() => {
                    navigate("tables");
                    setTableForm(true);
                  }}
                >
                  Add table
                </button>
              )
            )}
          </div>
        </header>
        <main id="merchant-main" className="mpos-main">
          <div className="merchant-pending" role="status">{busy ? "Saving changes…" : ""}</div>
          {error && (
            <div className="mpos-error" role="alert">
              Cannot update orders. The last update is shown.{" "}
              <button onClick={reload}>Retry</button>
            </div>
          )}
          {!place ? (
            <div className="mpos-onboard">
              <Store size={40} />
              <h1>Add a business</h1>
              <p>Add your business details. Then add menu items and tables.</p>
              <button className="btn" onClick={() => setListing("new")}>
                <Plus size={17} />
                Add business
              </button>
            </div>
          ) : (
            <>
              <div className="mpos-heading">
                <div>
                  <h1>
                    {navigation.find((item) => item.key === view)?.label ||
                      "Orders"}
                  </h1>
                </div>
                <div className="mpos-heading-actions">
                  {view === "menu" && (
                    <button
                      className="btn"
                      onClick={() => setDishEditor("new")}
                    >
                      <Plus size={17} />
                      Add item
                    </button>
                  )}
                  {view === "tables" && (
                    <button
                      className="btn"
                      onClick={() => {
                        setTableStart(
                          Math.max(
                            0,
                            ...tables.map((t) =>
                              Number(
                                t.label.match(/^Table\s+(\d+)$/i)?.[1] || 0,
                              ),
                            ),
                          ) + 1,
                        );
                        setTableForm(true);
                        setFormError("");
                      }}
                    >
                      <Plus size={17} />
                      Add tables
                    </button>
                  )}
                  {view === "sales" && (
                    <a
                      className="btn secondary"
                      href={mediaUrl(
                        "/api/merchant/places/" +
                          placeId +
                          "/orders.csv?range=" +
                          range,
                      )}
                      download
                    >
                      <ArrowDownToLine size={16} />
                      Export orders
                    </a>
                  )}
                  {view === "kitchen" && (
                    <button
                      className="btn secondary"
                      onClick={() => setFocus(!focus)}
                    >
                      {focus ? "Show navigation" : "Hide navigation"}
                    </button>
                  )}
                </div>
              </div>
              {(view === "orders" || view === "kitchen") && (
                <>
                  <div className="service-strip">
                    <span className="live-dot" />
                    <strong>
                      {newCount
                        ? `${newCount} new ${newCount === 1 ? "order is" : "orders are"} awaiting acceptance.`
                        : "No new orders."}
                    </strong>
                    <span>
                      {loading ? "Refreshing orders…" : lastSync
                        ? "Updated " +
                          new Date(lastSync).toLocaleTimeString("en-MY", {
                            timeZone: "Asia/Kuala_Lumpur",
                            hour: "2-digit",
                            minute: "2-digit",
                            hour12: false,
                          })
                        : ""}
                    </span>
                    <button
                      aria-pressed={sound}
                      onClick={async () => {
                        if (!sound) {
                          try {
                            audio.current = audio.current || new AudioContext();
                            await audio.current.resume();
                          } catch {
                            toast("Sound is unavailable in this browser.");
                            return;
                          }
                        }
                        setSound(!sound);
                      }}
                    >
                      {sound ? <Volume2 size={16} /> : <VolumeX size={16} />}
                      Sound {sound ? "on" : "off"}
                    </button>
                    <button
                      className="refresh-orders"
                      aria-label={loading ? "Refreshing orders" : "Refresh orders"}
                      disabled={loading}
                      onClick={reload}
                    >
                      <RefreshCw size={16} className={loading ? "spin" : undefined} aria-hidden="true" />
                    </button>
                  </div>
                  <div className="mpos-toolbar">
                    <label className="m-search">
                      <Search size={18} />
                      <input
                        aria-label="Search orders"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search order, table or customer"
                      />
                    </label>
                    <select
                      aria-label="Order date range"
                      value={range}
                      onChange={(e) => setRange(e.target.value)}
                    >
                      <option value="today">Today</option>
                      <option value="week">Last 7 days</option>
                      <option value="all">All dates</option>
                    </select>
                    {view === "orders" && (
                      <>
                        <select
                          aria-label="Filter order status"
                          value={statusFilter}
                          onChange={(e) => {
                            setStatusFilter(e.target.value);
                            if (
                              ["completed", "cancelled"].includes(
                                e.target.value,
                              )
                            )
                              setBoard(false);
                          }}
                        >
                          <option value="active">Active orders</option>
                          <option value="all">All orders</option>
                          {Object.entries(orderStage).map(([key, label]) => (
                            <option value={key} key={key}>
                              {label}
                            </option>
                          ))}
                        </select>
                        <div className="view-switch">
                          <button
                            className={board ? "active" : ""}
                            aria-label="Order board view"
                            aria-pressed={board}
                            onClick={() => {
                              setBoard(true);
                              if (
                                ["completed", "cancelled"].includes(
                                  statusFilter,
                                )
                              )
                                setStatusFilter("active");
                            }}
                          >
                            <LayoutGrid size={17} />
                          </button>
                          <button
                            className={!board ? "active" : ""}
                            aria-label="Order list view"
                            aria-pressed={!board}
                            onClick={() => setBoard(false)}
                          >
                            <List size={18} />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                  {view === "kitchen" && (
                    <div className="kitchen-summary">
                      <ChefHat size={19} />
                      <strong>Items in preparation</strong>
                      {Array.from(prepItems, ([name, count]) => (
                        <span key={name}>
                          {count} × {name}
                        </span>
                      ))}
                      {!prepItems.size && <span>No menu items in preparation.</span>}
                    </div>
                  )}
                  {board || view === "kitchen" ? (
                    <div className="m-order-board">
                      {[
                        {
                          key: "new",
                          label: "New orders",
                          statuses: ["new"],
                        },
                        {
                          key: "preparing",
                          label: "In preparation",
                          statuses: ["accepted", "preparing"],
                        },
                        {
                          key: "ready",
                          label: "Ready",
                          statuses: ["ready"],
                        },
                      ].map((column) => {
                        const orders = filteredOrders.filter((o) =>
                          column.statuses.includes(o.status),
                        );
                        return (
                          <section
                            className={"order-column " + column.key}
                            key={column.key}
                          >
                            <header>
                              <span className="column-dot" />
                              <h2>{column.label}</h2>
                              <span className="column-count">
                                {orders.length}
                              </span>
                            </header>
                            <div className="order-column-list">
                              {orders.map((o) => (
                                <OrderTicket
                                  key={o.id}
                                  order={o}
                                  busy={busy}
                                  onOpen={() => setSelectedOrder(o)}
                                  onAction={advance}
                                  kitchen={view === "kitchen"}
                                />
                              ))}
                              {!orders.length && (
                                <div className="empty-order-lane">
                                  {column.key === "new" ? (
                                    <ClipboardList />
                                  ) : column.key === "preparing" ? (
                                    <ChefHat />
                                  ) : (
                                    <Check />
                                  )}
                                  <h3>
                                    {column.key === "new"
                                      ? "No new orders"
                                      : column.key === "preparing"
                                        ? "No orders in preparation"
                                        : "No orders ready"}
                                  </h3>
                                  <p>
                                    {column.key === "new"
                                      ? "New orders appear here."
                                      : column.key === "preparing"
                                        ? "Accept an order to start preparation."
                                        : "Mark an order as ready after preparation."}
                                  </p>
                                </div>
                              )}
                            </div>
                          </section>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="m-order-list">
                      <div className="m-mobile-orders">
                        {filteredOrders.map((o) => (
                          <OrderTicket
                            key={o.id}
                            order={o}
                            busy={busy}
                            showStatus
                            onOpen={() => setSelectedOrder(o)}
                            onAction={advance}
                          />
                        ))}
                      </div>
                      <div className="m-desktop-orders table-scroll">
                        <table>
                          <thead>
                            <tr>
                              <th>Order / Table</th>
                              <th>Customer</th>
                              <th>Time</th>
                              <th>Status</th>
                              <th>Payment</th>
                              <th>Total</th>
                              <th>Details</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredOrders.map((o) => (
                              <tr key={o.id}>
                                <td>
                                  <strong>{o.tableLabel}</strong>
                                  <small>
                                    #{o.id.slice(0, 6).toUpperCase()}
                                  </small>
                                </td>
                                <td>
                                  {o.customerName}
                                  {o.sample && <small>Sample order</small>}
                                </td>
                                <td>{ageLabel(o.createdAt)}</td>
                                <td>
                                  <span className={"status " + o.status}>
                                    {orderStage[o.status]}
                                  </span>
                                </td>
                                <td>
                                  {o.paymentStatus === "paid_at_counter"
                                    ? "Paid"
                                    : "Pay at counter"}
                                </td>
                                <td>
                                  <strong>{money(o.totalCents / 100)}</strong>
                                </td>
                                <td>
                                  <button
                                    className="text-link"
                                    onClick={() => setSelectedOrder(o)}
                                  >
                                    View order
                                    <ArrowRight size={14} />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      {!filteredOrders.length && (
                        <Empty title="No orders match this view.">
                          Try a different date, status or search.
                        </Empty>
                      )}
                    </div>
                  )}
                  {board && view === "orders" && (
                    <div className="order-history-link">
                      <button
                        className="text-link"
                        onClick={() => {
                          setBoard(false);
                          setStatusFilter("completed");
                        }}
                      >
                        View served orders
                        <ArrowRight size={16} />
                      </button>
                    </div>
                  )}
                </>
              )}
              {view === "menu" && (
                <>
                  <div className="mpos-toolbar">
                    <label className="m-search">
                      <Search size={18} />
                      <input
                        aria-label="Search menu"
                        placeholder="Search items"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                      />
                    </label>
                    <p className="menu-count">
                      <strong>{menus.filter((m) => m.available).length}</strong>{" "}
                      available · {menus.length}{" "}
                      {menus.length === 1 ? "menu item" : "menu items"}
                    </p>
                  </div>
                  <div className="merchant-menu-layout">
                    <nav
                      className="menu-category-nav"
                      aria-label="Menu categories"
                    >
                      {["All items", ...categories].map((c) => (
                        <button
                          key={c}
                          className={category === c ? "active" : ""}
                          onClick={() => setCategory(c)}
                        >
                          {c}
                          <span>
                            {c === "All items"
                              ? menus.length
                              : menus.filter((m) => m.category === c).length}
                          </span>
                        </button>
                      ))}
                    </nav>
                    <section className="m-menu-items">
                      {filteredMenu.map((m) => (
                        <article
                          className={`m-menu-row ${!m.available ? "sold-out" : ""}`}
                          key={m.id}
                        >
                          <img
                            src={mediaUrl(m.image || place.image)}
                            alt={m.name}
                          />
                          <div className="m-menu-copy">
                            <span>{m.category}</span>
                            <h3>{m.name}</h3>
                            <p>{m.description}</p>
                            {!!m.variants?.length || !!m.addOns?.length ? (
                              <small>
                                {m.variants?.length || 0} options ·{" "}
                                {m.addOns?.length || 0}{" "}
                                {m.addOns?.length === 1 ? "extra" : "extras"}
                              </small>
                            ) : null}
                          </div>
                          <strong className="m-menu-price">
                            {money(m.priceCents / 100)}
                          </strong>
                          <label className="menu-availability">
                            <input
                              type="checkbox"
                              role="switch"
                              aria-label={"Availability for " + m.name}
                              checked={m.available}
                              disabled={busy}
                              onChange={() =>
                                mutate(
                                  "/merchant/menu/" + m.id,
                                  { ...m, available: !m.available },
                                  "PUT",
                                )
                              }
                            />
                            <span>
                              {m.available ? "Available" : "Sold out"}
                            </span>
                          </label>
                          <button
                            className="btn secondary"
                            onClick={() => setDishEditor(m)}
                          >
                            Edit item
                          </button>
                          <details className="menu-more">
                            <summary aria-label={"More actions for " + m.name}>
                              <MoreHorizontal size={20} />
                            </summary>
                            <button
                              disabled={busy}
                              onClick={() => {
                                if (
                                  confirm(
                                    "Remove " + m.name + " from your menu?",
                                  )
                                )
                                  mutate(
                                    "/merchant/menu/" + m.id,
                                    {},
                                    "DELETE",
                                  );
                              }}
                            >
                              Delete item
                            </button>
                          </details>
                        </article>
                      ))}
                      {!filteredMenu.length && (
                        <Empty
                          title={
                            menus.length
                              ? "A different craving, perhaps?"
                              : "What’s cooking?"
                          }
                        >
                          {menus.length
                            ? "No items match the search."
                            : "Add a menu item."}
                        </Empty>
                      )}
                    </section>
                  </div>
                </>
              )}
              {view === "tables" && (
                <>
                  <div className="table-setup-bar">
                    <label className="m-search">
                      <Search size={18} />
                      <input
                        aria-label="Search tables"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Find a table or dining area"
                      />
                    </label>
                    <button
                      className="btn secondary"
                      disabled={!tables.some((t) => t.active) || printing}
                      onClick={() => {
                        printed.current = false;
                        setPrintReady(0);
                        setPrinting(true);
                      }}
                    >
                      <Printer size={16} />
                      {printing ? "Prepare QR codes…" : "Print QR codes"}
                    </button>
                  </div>
                  <div className="table-legend">
                    <span>
                      <i className="table-state-dot active" />
                      {
                        tables.filter(
                          (t) => services.get(t.id)?.occupied,
                        ).length
                      }{" "}
                      occupied
                    </span>
                    <span>
                      <i className="table-state-dot" />
                      {
                        tables.filter(
                          (t) =>
                            t.active && !services.get(t.id)?.occupied,
                        ).length
                      }{" "}
                      available
                    </span>
                    <span>
                      <i className="table-state-dot disabled" />
                      {tables.filter((t) => !t.active).length} QR paused
                    </span>
                  </div>
                  <div className="m-table-grid">
                    {tables
                      .filter((t) =>
                        [t.label, t.area || "Main dining"]
                          .join(" ")
                          .toLowerCase()
                          .includes(query.toLowerCase()),
                      )
                      .map((t) => {
                        const service = services.get(t.id)!,
                          occupied = service.occupied,
                          clearReason = service.activeOrders.length
                            ? "Complete orders before clearing the table."
                            : service.unpaidOrders.length
                              ? "Record payment before clearing the table."
                              : "";
                        return (
                          <article
                            className={`m-table-card ${occupied ? "occupied" : ""} ${!t.active ? "qr-disabled" : ""}`}
                            key={t.id}
                          >
                            <header>
                              <span>
                                <Users size={15} />
                                {t.seats || 2} seats
                              </span>
                              <button
                                className="round"
                                aria-label={"Manage " + t.label}
                                onClick={() => setSelectedTable(t)}
                              >
                                <MoreHorizontal size={19} />
                              </button>
                            </header>
                            <button
                              className="table-main-button"
                              onClick={() => setSelectedTable(t)}
                            >
                              <TableProperties size={33} />
                              <h2>{t.label}</h2>
                              <p>{t.area || "Main dining"}</p>
                              <span
                                className={
                                  "table-state " + (occupied ? "occupied" : "")
                                }
                              >
                                {occupied ? "Occupied" : "Ready for guests"}
                              </span>
                              {occupied && (
                                <small className="table-service-detail">
                                  {service.activeOrders.length
                                    ? `${service.activeOrders.length} active ${service.activeOrders.length === 1 ? "order" : "orders"}`
                                    : "Guests seated"}
                                </small>
                              )}
                              {!t.active && (
                                <small className="table-service-detail">
                                  QR paused
                                </small>
                              )}
                            </button>
                            <div className="table-service-actions">
                              <button
                                className="btn secondary"
                                aria-label={
                                  (occupied ? "Clear " : "Seat guests at ") +
                                  t.label
                                }
                                aria-describedby={
                                  clearReason ? "table-note-" + t.id : undefined
                                }
                                disabled={busy || (occupied && !!clearReason)}
                                onClick={() =>
                                  mutate(
                                    "/merchant/tables/" + t.id + "/occupancy",
                                    { occupied: !occupied },
                                  )
                                }
                              >
                                {occupied ? "Clear table" : "Seat guests"}
                              </button>
                              {clearReason && (
                                <p
                                  className="table-service-note"
                                  id={"table-note-" + t.id}
                                >
                                  {clearReason}
                                </p>
                              )}
                            </div>
                            <footer>
                              {occupied && service.orders.length > 0 ? (
                                <button
                                  className="text-link"
                                  onClick={() => {
                                    navigate("orders");
                                    setStatusFilter("all");
                                    setBoard(false);
                                    setQuery(t.label);
                                  }}
                                >
                                  View orders ·{" "}
                                  {money(service.totalCents / 100)}
                                  <ArrowRight size={14} />
                                </button>
                              ) : (
                                <button
                                  className="text-link"
                                  onClick={() => setSelectedTable(t)}
                                >
                                  <QrCode size={15} />
                                  View QR code
                                </button>
                              )}
                              <button
                                className="table-qr-toggle"
                                aria-label={
                                  (t.active
                                    ? "Pause QR for "
                                    : "Enable QR for ") + t.label
                                }
                                disabled={busy}
                                onClick={() =>
                                  mutate("/merchant/tables/" + t.id, {
                                    active: !t.active,
                                  })
                                }
                              >
                                {t.active ? "Pause" : "Enable"}
                              </button>
                            </footer>
                          </article>
                        );
                      })}
                  </div>
                  {!tables.length && (
                    <Empty title="No tables">
                      Select Add tables to create QR codes.
                    </Empty>
                  )}
                  {tables.length > 0 &&
                    !tables.some((t) =>
                      [t.label, t.area || "Main dining"]
                        .join(" ")
                        .toLowerCase()
                        .includes(query.toLowerCase()),
                    ) && (
                      <Empty title="No tables match the search">
                        <button
                          className="btn secondary"
                          onClick={() => setQuery("")}
                        >
                          Clear search
                        </button>
                      </Empty>
                    )}
                </>
              )}
              {view === "cashier" && place && (
                <Cashier
                  key={place.id}
                  place={place}
                  orders={allOrders}
                  tables={tables}
                  payments={(data.payments || []).filter(
                    (payment) => payment.placeId === place.id,
                  )}
                  initialOrderId={pendingTab ? pendingTab.orderId ?? null : params.get("order")}
                  onChange={paymentChanged}
                  onViewOrders={() => navigate("orders")}
                />
              )}
              {view === "sales" && (
                <>
                  <div className="mpos-toolbar">
                    <div className="tabs sales-period">
                      {[
                        ["today", "Today"],
                        ["week", "Last 7 days"],
                        ["all", "All time"],
                      ].map(([key, label]) => (
                        <button
                          key={key}
                          className={range === key ? "active" : ""}
                          onClick={() => setRange(key)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <span className="muted">Times shown in Malaysia time</span>
                  </div>
                  <div className="m-sales-summary">
                    <div>
                      <span>Served order value</span>
                      <strong>{money(totalSales / 100)}</strong>
                      <small>Based on served orders</small>
                    </div>
                    <div>
                      <span>Orders received</span>
                      <strong>{selectedRange.length}</strong>
                      <small>
                        {completed.length} served ·{" "}
                        {
                          selectedRange.filter((o) => o.status === "cancelled")
                            .length
                        }{" "}
                        cancelled
                      </small>
                    </div>
                    <div>
                      <span>Average served order</span>
                      <strong>
                        {money(
                          completed.length
                            ? totalSales / completed.length / 100
                            : 0,
                        )}
                      </strong>
                      <small>For the selected period</small>
                    </div>
                    <div>
                      <span>Payment recorded</span>
                      <strong>
                        {money(
                          selectedRange
                            .filter(
                              (o) => o.paymentStatus === "paid_at_counter",
                            )
                            .reduce((n, o) => n + o.totalCents, 0) / 100,
                        )}
                      </strong>
                      <small>Recorded at the counter</small>
                    </div>
                  </div>
                  <div className="section-head">
                    <h2>Order history</h2>
                    <span>
                      {selectedRange.length}{" "}
                      {selectedRange.length === 1 ? "order" : "orders"}
                    </span>
                  </div>
                  <div className="table-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>Order / table</th>
                          <th>Placed</th>
                          <th>Customer</th>
                          <th>Status</th>
                          <th>Total</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        {selectedRange.map((o) => (
                          <tr key={o.id}>
                            <td>
                              <strong>{o.tableLabel}</strong>
                              <small>#{o.id.slice(0, 6).toUpperCase()}</small>
                            </td>
                            <td>
                              {new Date(o.createdAt).toLocaleString("en-MY", {
                                timeZone: "Asia/Kuala_Lumpur",
                                day: "numeric",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </td>
                            <td>{o.customerName}</td>
                            <td>
                              <span className={"status " + o.status}>
                                {orderStage[o.status]}
                              </span>
                            </td>
                            <td>{money(o.totalCents / 100)}</td>
                            <td>
                              <button
                                className="text-link"
                                onClick={() => setSelectedOrder(o)}
                              >
                                View
                                <ArrowRight size={14} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {!selectedRange.length && (
                      <Empty title="No orders">
                        Orders appear here after customers place them.
                      </Empty>
                    )}
                  </div>
                </>
              )}
              {view === "settings" && (
                <div className="merchant-settings-layout">
                  <OrderingSettings
                    key={place.id}
                    place={place}
                    onSaved={reload}
                  />
                  <aside className="m-listing-summary">
                    <img src={mediaUrl(place.image)} alt={place.dish} />
                    <span className={"status " + place.status}>
                      {place.status}
                    </span>
                    <h2>{place.name}</h2>
                    <p>{place.address}</p>
                    <dl>
                      <div>
                        <dt>Opening hours</dt>
                        <dd>
                          {place.opensAt}–{place.closesAt} MYT
                        </dd>
                      </div>
                      <div>
                        <dt>Food discovery</dt>
                        <dd>
                          {place.status === "approved"
                            ? "Listed on Makanlah"
                            : "Awaiting review"}
                        </dd>
                      </div>
                    </dl>
                    <button
                      className="btn secondary"
                      onClick={() => setListing(place)}
                    >
                      Edit business details
                    </button>
                    <button
                      className="text-link"
                      onClick={() => setListing("new")}
                    >
                      <Plus size={15} />
                      Register another business
                    </button>
                  </aside>
                </div>
              )}
            </>
          )}
        </main>
      </div>
      {selectedOrder && (
        <Drawer
          title={"Order #" + selectedOrder.id.slice(0, 6).toUpperCase()}
          onClose={() => setSelectedOrder(null)}
        >
          <div className="order-detail-meta">
            <h3>{selectedOrder.tableLabel}</h3>
            <span className={"status " + selectedOrder.status}>
              {orderStage[selectedOrder.status]}
            </span>
            <p>
              {selectedOrder.customerName} · {ageLabel(selectedOrder.createdAt)}
            </p>
          </div>
          <TicketItems order={selectedOrder} />
          {selectedOrder.note && (
            <div className="ticket-note">{selectedOrder.note}</div>
          )}
          <div className="cart-total">
            <strong>Total</strong>
            <strong>{money(selectedOrder.totalCents / 100)}</strong>
          </div>
          <div className="order-payment-state">
            <ReceiptText size={18} />
            <div>
              <strong>
                {selectedOrder.paymentStatus === "paid_at_counter"
                  ? "Paid"
                  : "Unpaid"}
              </strong>
              <small>Record payment after the customer pays.</small>
            </div>
            {selectedOrder.status !== "cancelled" &&
              selectedOrder.paymentStatus !== "paid_at_counter" && (
                <button
                  className="text-link"
                  onClick={() => {
                    navigate("cashier", selectedOrder.id);
                    setSelectedOrder(null);
                  }}
                >
                  Accept payment
                </button>
              )}
            {selectedOrder.paymentId && (
              <a
                className="text-link"
                href={mediaUrl(
                  "/api/merchant/payments/" +
                    selectedOrder.paymentId +
                    "/receipt",
                )}
                target="_blank"
                rel="noreferrer"
              >
                View receipt
              </a>
            )}
            {selectedOrder.status !== "cancelled" &&
              selectedOrder.paymentStatus === "paid_at_counter" &&
              !selectedOrder.paymentId && (
                <button
                  className="text-link"
                  disabled={busy}
                  onClick={() =>
                    confirm(
                      "Reverse this payment record? Return any money separately.",
                    ) &&
                    mutate(
                      "/merchant/orders/" + selectedOrder.id + "/payment",
                      { paid: false },
                    )
                  }
                >
                  Reverse payment record
                </button>
              )}
          </div>
          <div className="drawer-save">
            {nextStage[selectedOrder.status] && (
              <button
                className="btn"
                disabled={busy}
                onClick={() =>
                  advance(selectedOrder, nextStage[selectedOrder.status]!)
                }
              >
                {nextLabel[selectedOrder.status]}
                <Check size={16} />
              </button>
            )}
            {["new", "accepted", "preparing"].includes(
              selectedOrder.status,
            ) && (
              <button
                className="text-link"
                disabled={busy}
                onClick={() => advance(selectedOrder, "cancelled")}
              >
                Cancel order
              </button>
            )}
          </div>
        </Drawer>
      )}
      {dishEditor && place && (
        <DishEditor
          place={place}
          item={dishEditor === "new" ? undefined : dishEditor}
          categories={categories}
          onClose={() => setDishEditor(null)}
          onSaved={() => {
            setDishEditor(null);
            reload();
            toast("Menu saved.");
          }}
        />
      )}
      {selectedTable && place && (
        <TableQR
          table={selectedTable}
          place={place}
          origin={origin}
          onClose={() => setSelectedTable(null)}
          onSaved={() => {
            setSelectedTable(null);
            reload();
          }}
        />
      )}
      {tableForm && (
        <Drawer title="Add tables" onClose={() => setTableForm(false)}>
          <p>Create a QR code for each table.</p>
          <form
            className="create-tables-form"
            onSubmit={async (e) => {
              e.preventDefault();
              setFormError("");
              setBusy(true);
              try {
                const r = await send<{ tables: Table[] }>(
                  "/merchant/places/" + placeId + "/tables/batch",
                  {
                    prefix: "Table",
                    start: tableStart,
                    count: tableCount,
                    seats: tableSeats,
                    area: tableArea,
                  },
                );
                toast(
                  r.tables.length
                    ? `${r.tables.length} table QR ${r.tables.length === 1 ? "code is" : "codes are"} ready.`
                    : "These table names already exist. Try a different starting number.",
                );
                reload();
                setTableForm(false);
              } catch (e) {
                setFormError((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <Field label="Dining area">
              <input
                value={tableArea}
                maxLength={60}
                required
                onChange={(e) => setTableArea(e.target.value)}
              />
            </Field>
            <div className="form-grid">
              <Field label="First table number">
                <input
                  type="number"
                  min="1"
                  max="999"
                  required
                  value={tableStart}
                  onChange={(e) => setTableStart(Number(e.target.value))}
                />
              </Field>
              <Field label="Number of tables">
                <input
                  type="number"
                  min="1"
                  max="30"
                  required
                  value={tableCount}
                  onChange={(e) => setTableCount(Number(e.target.value))}
                />
              </Field>
            </div>
            <Field label="Seats per table">
              <input
                type="number"
                min="1"
                max="30"
                required
                value={tableSeats}
                onChange={(e) => setTableSeats(Number(e.target.value))}
              />
            </Field>
            <div className="table-create-preview">
              <QrCode size={28} />
              <span>
                Table {String(tableStart).padStart(2, "0")}
                {tableCount > 1
                  ? " — Table " +
                    String(tableStart + tableCount - 1).padStart(2, "0")
                  : ""}
              </span>
              <small>Existing table names are skipped.</small>
            </div>
            {formError && (
              <p className="form-error" role="alert">
                {formError}
              </p>
            )}
            <button className="btn full" disabled={busy}>
              {busy ? "Creating…" : "Create table QR codes"}
            </button>
          </form>
        </Drawer>
      )}
      {listing && (
        <Drawer
          title={
            listing === "new"
              ? "Register a business"
              : "Update your business details"
          }
          onClose={() => setListing(null)}
        >
          <ListingEditor
            place={listing === "new" ? undefined : listing}
            onClose={() => setListing(null)}
            onSaved={() => {
              setListing(null);
              reload();
            }}
          />
        </Drawer>
      )}
      {printing && place && (
        <div className="print-table-sheet">
          {tables
            .filter((t) => t.active)
            .map((t) => (
              <QRArtwork
                key={t.id}
                table={t}
                place={place}
                origin={origin}
                onReady={() => setPrintReady((n) => n + 1)}
                onError={() => {
                  setPrinting(false);
                  toast("Cannot create the QR codes. Try again.");
                }}
              />
            ))}
        </div>
      )}
    </div>
  );
}
