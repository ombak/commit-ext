import { useState, useEffect } from "react";
import {
  getCategories,
  saveCategory,
  deleteCategory,
} from "../services/categoryService";
import { Plus, Trash2, ListOrdered } from "lucide-react";

const COLORS = [
  { label: "Red", value: "bg-red-500", hex: "#ef4444" },
  { label: "Blue", value: "bg-blue-500", hex: "#3b82f6" },
  { label: "Green", value: "bg-green-500", hex: "#22c55e" },
  { label: "Yellow", value: "bg-amber-400", hex: "#fbbf24" },
  { label: "Purple", value: "bg-purple-500", hex: "#a855f7" },
  { label: "Orange", value: "bg-orange-500", hex: "#f97316" },
];

function Categories() {
  const [categories, setCategories] = useState([]);
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState(COLORS[0]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetch = async () => {
      try {
        setCategories(await getCategories());
      } catch {
        setError("Failed to load categories.");
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  const handleAdd = async () => {
    if (!newName.trim()) return;
    try {
      const category = await saveCategory({
        name: newName,
        color: newColor.value,
        hex: newColor.hex,
      });
      setCategories((prev) => [...prev, category]);
      setNewName("");
    } catch {
      setError("Failed to add category.");
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this category?")) return;
    try {
      await deleteCategory(id);
      setCategories((prev) => prev.filter((c) => c.id !== id));
    } catch {
      setError("Failed to delete category.");
    }
  };

  if (loading)
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: "100%",
        }}
      >
        <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>
          Loading...
        </p>
      </div>
    );

  return (
    <div
      style={{
        padding: "20px 16px",
        display: "flex",
        flexDirection: "column",
        gap: "16px",
      }}
    >
      {/* Header */}
      <div>
        <h2
          style={{
            fontSize: "18px",
            fontWeight: "600",
            letterSpacing: "-0.02em",
            color: "var(--text-primary)",
          }}
        >
          Categories
        </h2>
        <p
          style={{
            fontSize: "12px",
            color: "var(--text-muted)",
            marginTop: "2px",
          }}
        >
          Organize your comments with custom categories
        </p>
      </div>

      {error && (
        <div
          style={{
            background: "var(--accent-soft)",
            border: "1px solid #fca5a5",
            borderRadius: "10px",
            padding: "12px 16px",
            fontSize: "13px",
            color: "var(--accent)",
          }}
        >
          {error}
        </div>
      )}

      {/* Add Form */}
      <div
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border)",
          borderRadius: "16px",
          padding: "16px",
          display: "flex",
          flexDirection: "column",
          gap: "16px",
        }}
      >
        <p
          style={{
            fontSize: "12px",
            fontWeight: "500",
            color: "var(--text-secondary)",
            textTransform: "uppercase",
            letterSpacing: "0.06em",
          }}
        >
          New Category
        </p>
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          placeholder="Category name..."
          style={{
            width: "100%",
            padding: "10px 14px",
            border: "1px solid var(--border)",
            borderRadius: "10px",
            fontSize: "13px",
            color: "var(--text-primary)",
            background: "var(--bg)",
            outline: "none",
            fontFamily: "DM Sans, sans-serif",
          }}
        />
        {/* Color Picker */}
        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          {COLORS.map((color) => (
            <button
              key={color.value}
              onClick={() => setNewColor(color)}
              style={{
                width: "18px",
                height: "18px",
                borderRadius: "50%",
                background: color.hex,
                border: "none",
                cursor: "pointer",
                outline:
                  newColor.value === color.value
                    ? `2px solid ${color.hex}`
                    : "none",
                outlineOffset: "2px",
                transition: "transform 0.1s ease",
                transform:
                  newColor.value === color.value ? "scale(1.15)" : "scale(1)",
              }}
            />
          ))}
        </div>
        <button
          onClick={handleAdd}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "6px",
            padding: "10px",
            background: "var(--text-primary)",
            color: "var(--bg)",
            border: "none",
            borderRadius: "10px",
            fontSize: "13px",
            fontWeight: "500",
            cursor: "pointer",
            fontFamily: "DM Sans, sans-serif",
          }}
        >
          <Plus size={15} strokeWidth={2.5} />
          Add Category
        </button>
      </div>

      {/* Category List */}
      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        {categories.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              padding: "32px 16px",
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: "16px",
            }}
          >
            <ListOrdered
              size={24}
              color="var(--text-muted)"
              strokeWidth={1.5}
              style={{ margin: "0 auto 8px" }}
            />
            <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>
              No categories yet
            </p>
          </div>
        ) : (
          categories.map((cat) => (
            <div
              key={cat.id}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: "12px",
                padding: "12px 14px",
              }}
            >
              <div
                style={{ display: "flex", alignItems: "center", gap: "10px" }}
              >
                <div
                  style={{
                    width: "10px",
                    height: "10px",
                    borderRadius: "50%",
                    background: cat.hex || "#6b7280",
                    flexShrink: 0,
                  }}
                />
                <span
                  style={{
                    fontSize: "13px",
                    fontWeight: "500",
                    color: "var(--text-primary)",
                  }}
                >
                  {cat.name}
                </span>
              </div>
              <button
                onClick={() => handleDelete(cat.id)}
                className="flex items-center justify-center w-7 h-7 rounded-full bg-red-50 hover:bg-red-100 text-red-400 hover:text-red-600 transition"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default Categories;
