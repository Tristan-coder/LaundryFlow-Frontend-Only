import { WorkspaceSearch } from "./WorkspaceSearch.jsx";
import { Suspense, useEffect, useRef, useState } from "react";
import {
  Activity,
  BarChart3,
  Bell,
  ChevronDown,
  ClipboardList,
  LayoutDashboard,
  Menu,
  PackageCheck,
  PanelLeftClose,
  Plus,
  Search,
  Settings,
  Shirt,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  Wallet,
  WifiOff,
  X,
} from "lucide-react";
import {
  NavLink,
  Link,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  useChangeRole,
  useFeedback,
  useLaundryState,
  useRole,
} from "../../app/providers/LaundryProvider.jsx";
import { Avatar, Badge, Button } from "../ui/index.js";
import { lookup, overdue } from "../../domain/readModels.js";
const nav = [
  [
    "OVERVIEW",
    [
      ["Dashboard", "/", LayoutDashboard],
      ["Orders", "/orders", ClipboardList],
      ["New Order", "/orders/new", Plus],
    ],
  ],
  [
    "MANAGEMENT",
    [
      ["Customers", "/customers", Users],
      ["Services & Pricing", "/services", SlidersHorizontal],
      ["Payments", "/payments", Wallet],
      ["Pickup Management", "/pickup", PackageCheck],
    ],
  ],
  [
    "ANALYTICS",
    [
      ["Reports", "/reports", BarChart3],
      ["Activity Logs", "/activity", Activity],
    ],
  ],
  [
    "SYSTEM",
    [
      ["Staff Management", "/staff", ShieldCheck, true],
      ["Settings", "/settings", Settings, true],
    ],
  ],
];
function getTitle(path) {
  if (path.endsWith("/edit")) return "Edit order";
  if (path.startsWith("/orders/") && path !== "/orders/new")
    return "Order details";
  return (
    nav.flatMap((a) => a[1]).find((a) => a[1] === path)?.[0] || "LaundryFlow"
  );
}
export function Layout() {
  const state = useLaundryState(),
    role = useRole(),
    changeRole = useChangeRole();
  const { pathname } = useLocation(),
    navigate = useNavigate();
  const [drawer, setDrawer] = useState(false),
    [compact, setCompact] = useState(false),
    [menu, setMenu] = useState(""),
    [global, setGlobal] = useState(false),
    [searchVersion, setSearchVersion] = useState(0);
  const shellRef = useRef(null);
  const alerts = state.orders.filter(overdue);
  const who = role === "Admin" ? "Alex Reyes" : "Jamie Cruz";
  useEffect(() => {
    setDrawer(false);
    setMenu("");
    setGlobal(false);
    window.scrollTo(0, 0);
  }, [pathname]);
  useEffect(() => {
    const key = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setGlobal(true);
      }
      if (e.key === "Escape") {
        setDrawer(false);
        setMenu("");
      }
    };
    const outside = (e) => {
      if (!shellRef.current?.contains(e.target)) setMenu("");
    };
    window.addEventListener("keydown", key);
    document.addEventListener("pointerdown", outside);
    return () => {
      window.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", outside);
    };
  }, []);
  return (
    <div
      className={
        "app " + (compact ? "compact " : "") + (drawer ? "mobile-open" : "")
      }
    >
      <button
        className="mobile-scrim"
        aria-label="Close navigation"
        tabIndex={drawer ? 0 : -1}
        onClick={() => setDrawer(false)}
      />
      <aside className="sidebar" aria-label="Sidebar">
        <div className="brand">
          <Link to="/" aria-label="LaundryFlow dashboard">
            <img
              className="brand-icon"
              src={import.meta.env.BASE_URL + "brand/laundryflow-mark.svg"}
              alt=""
              width="37"
              height="37"
            />
            <div>
              <strong>LaundryFlow</strong>
              <small>OPERATIONS SUITE</small>
            </div>
          </Link>
          <button
            className="collapse"
            onClick={() => {
              setCompact(!compact);
            }}
            aria-label={compact ? "Expand sidebar" : "Collapse sidebar"}
          >
            <PanelLeftClose size={16} />
          </button>
          <button
            className="drawer-close"
            onClick={() => setDrawer(false)}
            aria-label="Close sidebar"
          >
            <X size={19} />
          </button>
        </div>
        <nav>
          {nav.map(([heading, items]) => (
            <div className="nav-group" key={heading}>
              <p>{heading}</p>
              {items
                .filter((i) => !i[3] || role === "Admin")
                .map(([label, path, Icon]) => (
                  <NavLink
                    key={path}
                    end={path !== "/orders"}
                    className={({ isActive }) =>
                      isActive &&
                      !(path === "/orders" && pathname === "/orders/new")
                        ? "current "
                        : ""
                    }
                    to={path}
                    title={label}
                    onClick={() => setDrawer(false)}
                  >
                    <Icon size={17} />
                    <span>{label}</span>
                    {path === "/orders/new" && <b />}
                  </NavLink>
                ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="workspace-card">
            <span className="ws-icon">
              <Shirt size={17} />
            </span>
            <div>
              <strong>{state.settings.business}</strong>
              <small>
                <i /> Demo workspace
              </small>
            </div>
          </div>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="top-left">
            <Button
              icon={Menu}
              aria-label="Open navigation"
              className="icon-btn hamburger"
              onClick={() => setDrawer(!drawer)}
            />
            <span className="crumb">
              Workspace <b>/</b> <strong>{getTitle(pathname)}</strong>
            </span>
          </div>
          <div className="top-right" ref={shellRef}>
            <button
              className="global-btn"
              onClick={() => {
                setSearchVersion((version) => version + 1);
                setGlobal(true);
              }}
              aria-label="Search workspace"
            >
              <Search size={16} />
              <span>Search anything…</span>
              <kbd>Ctrl K</kbd>
            </button>
            <div className="popup-anchor">
              <button
                className="icon-btn bell"
                aria-label="Notifications"
                aria-expanded={menu === "alerts"}
                onClick={() => setMenu(menu === "alerts" ? "" : "alerts")}
              >
                <Bell size={19} />
                {alerts.length > 0 && <i />}
              </button>
              {menu === "alerts" && (
                <div className="pop">
                  <h3>
                    Pickup alerts <Badge tone="amber">{alerts.length}</Badge>
                  </h3>
                  {alerts.length ? (
                    alerts.slice(0, 5).map((o) => (
                      <Link
                        key={o.id}
                        to={"/orders/" + o.id}
                        onClick={() => setMenu("")}
                      >
                        <span>
                          {o.id} · {lookup(state.customers, o.customerId)?.name}
                        </span>
                        <small>Pickup overdue</small>
                      </Link>
                    ))
                  ) : (
                    <p>Nothing overdue right now.</p>
                  )}
                </div>
              )}
            </div>
            <div className="popup-anchor">
              <button
                className="profile-btn"
                aria-label="Profile and demo role"
                aria-expanded={menu === "profile"}
                onClick={() => setMenu(menu === "profile" ? "" : "profile")}
              >
                <Avatar name={who} />
                <div>
                  <strong>{who}</strong>
                  <small>{role} demo</small>
                </div>
                <ChevronDown size={15} />
              </button>
              {menu === "profile" && (
                <div className="pop profile-pop">
                  <h3>Switch demo role</h3>
                  {["Admin", "Staff"].map((r) => (
                    <button
                      key={r}
                      onClick={() => {
                        changeRole(r);
                        setMenu("");
                        if (
                          r === "Staff" &&
                          ["/settings", "/staff"].includes(pathname)
                        )
                          navigate("/");
                      }}
                    >
                      <span>{r} view</span>
                      {role === r && <small>Active</small>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </header>
        <main id="main">
          <StorageWarning />
          <Suspense
            fallback={
              <p className="route-message" role="status">
                Loading workspace…
              </p>
            }
          >
            <Outlet />
          </Suspense>
        </main>
      </div>
      <WorkspaceNotice />
      <WorkspaceSearch
        key={searchVersion}
        open={global}
        onClose={() => setGlobal(false)}
      />
    </div>
  );
}

function StorageWarning() {
  const { warning } = useFeedback();
  return (
    warning && (
      <div className="storage-alert" role="status">
        <WifiOff size={16} />
        {warning}
      </div>
    )
  );
}

function WorkspaceNotice() {
  const { notice } = useFeedback();
  return (
    notice && (
      <div className="toast" role="status">
        <span>✓</span>
        {notice}
      </div>
    )
  );
}
