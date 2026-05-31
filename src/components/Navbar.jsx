import { NavLink } from "react-router-dom";
import {
  LampDesk,
  MessageSquareMore,
  LibraryBig,
  BarChart2,
  MonitorCog,
} from "lucide-react";

const navItems = [
  { to: "/dashboard", icon: LampDesk, label: "Dashboard" },
  { to: "/comments", icon: MessageSquareMore, label: "Comments" },
  { to: "/categories", icon: LibraryBig, label: "Categories" },
  { to: "/analytics", icon: BarChart2, label: "Analytics" },
  { to: "/settings", icon: MonitorCog, label: "Settings" },
];

function Navbar() {
  return (
    <nav
      style={{
        background: "var(--surface)",
        borderBottom: "1px solid var(--border)",
        padding: "5px 8px",
      }}
    >
      <div className="flex justify-around items-center">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            style={({ isActive }) => ({
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "3px",
              padding: "10px 12px",
              fontSize: "10px",
              fontWeight: "500",
              letterSpacing: "0.02em",
              color: isActive ? "var(--accent)" : "var(--text-muted)",
              borderBottom: isActive
                ? "2px solid var(--accent)"
                : "2px solid transparent",
              transition: "all 0.15s ease",
              textDecoration: "none",
            })}
          >
            {({ isActive }) => (
              <>
                <Icon size={18} strokeWidth={isActive ? 2.5 : 1.8} />
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

export default Navbar;
