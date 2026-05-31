import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  MessageSquareMore,
  LibraryBig,
  BarChart2,
  Settings2,
} from "lucide-react";

const navItems = [
  { to: "/dashboard", icon: LayoutDashboard, label: "Home" },
  { to: "/comments", icon: MessageSquareMore, label: "Comments" },
  { to: "/categories", icon: LibraryBig, label: "Categories" },
  { to: "/analytics", icon: BarChart2, label: "Analytics" },
  { to: "/settings", icon: Settings2, label: "Settings" },
];

function Navbar() {
  return (
    <nav
      style={{
        flexShrink: 0,
        background: "var(--surface)",
        borderTop: "1px solid var(--border)",
        display: "flex",
        justifyContent: "space-around",
        alignItems: "center",
        padding: "4px 0",
      }}
    >
      {navItems.map(({ to, icon: Icon, label }) => (
        <NavLink
          key={to}
          to={to}
          style={({ isActive }) => ({
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "3px",
            padding: "8px 14px",
            fontSize: "10px",
            fontWeight: "500",
            letterSpacing: "0.02em",
            color: isActive ? "var(--accent)" : "var(--text-muted)",
            textDecoration: "none",
            transition: "color 0.15s ease",
            borderRadius: "10px",
            background: isActive ? "var(--accent-soft)" : "transparent",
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
    </nav>
  );
}

export default Navbar;
