import { useEffect, useMemo, useState } from "react";
import { createItem, deleteItem, getCategories, getItems, getStats, updateItem } from "./services/api";

const defaultFilters = {
  search: "",
  category: "all",
  stock: "all",
  sortBy: "newest",
  page: 1,
  limit: 10
};

const emptyForm = {
  name: "",
  sku: "",
  category: "",
  quantity: 0,
  unitPrice: 0,
  reorderLevel: 10,
  supplier: ""
};

const money = (value) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(
    value || 0
  );

const statusClassMap = {
  "In Stock": "status status-ok",
  "Low Stock": "status status-warn",
  "Out of Stock": "status status-danger"
};

function App() {
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState({
    totalProducts: 0,
    lowStockItems: 0,
    totalUnits: 0,
    totalValue: 0
  });
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState(defaultFilters);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const mergedCategories = useMemo(() => {
    const fromItems = items.map((item) => item.category);
    return [...new Set([...categories, ...fromItems])].filter(Boolean).sort();
  }, [categories, items]);

  const loadData = async (currentFilters = filters) => {
    try {
      setIsLoading(true);
      setError("");

      const [itemsRes, statsRes, categoriesRes] = await Promise.all([
        getItems(currentFilters),
        getStats(),
        getCategories()
      ]);

      setItems(itemsRes.data.data);
      setPagination(itemsRes.data.pagination);
      setStats(statsRes.data);
      setCategories(categoriesRes.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Failed to load inventory data.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.page, filters.category, filters.limit, filters.search, filters.sortBy, filters.stock]);

  const onFilterChange = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      page: key === "page" ? value : 1
    }));
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setForm(emptyForm);
    setIsModalOpen(true);
    setError("");
    setSuccess("");
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      sku: item.sku,
      category: item.category,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      reorderLevel: item.reorderLevel,
      supplier: item.supplier || ""
    });
    setIsModalOpen(true);
    setError("");
    setSuccess("");
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingItem(null);
    setForm(emptyForm);
  };

  const handleSave = async (event) => {
    event.preventDefault();
    try {
      setIsSubmitting(true);
      setError("");
      setSuccess("");

      const payload = {
        ...form,
        quantity: Number(form.quantity),
        unitPrice: Number(form.unitPrice),
        reorderLevel: Number(form.reorderLevel)
      };

      if (editingItem) {
        await updateItem(editingItem._id, payload);
        setSuccess("Item updated.");
      } else {
        await createItem(payload);
        setSuccess("Item created.");
      }

      closeModal();
      await loadData();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Failed to save item.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this item?")) {
      return;
    }
    try {
      setError("");
      setSuccess("");
      await deleteItem(id);
      setSuccess("Item deleted.");
      await loadData();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Failed to delete item.");
    }
  };

  return (
    <div className="app-shell">
      <div className="bg-glow bg-glow-a" />
      <div className="bg-glow bg-glow-b" />

      <header className="topbar container">
        <div>
          <p className="eyebrow">Warehouse OS</p>
          <h1>Inventory Management Dashboard</h1>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>
          Add Product
        </button>
      </header>

      <main className="container content">
        <section className="stats-grid">
          <article className="stat-card">
            <p>Total Products</p>
            <h3>{stats.totalProducts}</h3>
          </article>
          <article className="stat-card">
            <p>Low Stock Items</p>
            <h3>{stats.lowStockItems}</h3>
          </article>
          <article className="stat-card">
            <p>Total Units</p>
            <h3>{stats.totalUnits}</h3>
          </article>
          <article className="stat-card">
            <p>Inventory Value</p>
            <h3>{money(stats.totalValue)}</h3>
          </article>
        </section>

        <section className="panel controls">
          <input
            className="input"
            placeholder="Search name, SKU, supplier..."
            value={filters.search}
            onChange={(e) => onFilterChange("search", e.target.value)}
          />
          <select className="input" value={filters.category} onChange={(e) => onFilterChange("category", e.target.value)}>
            <option value="all">All Categories</option>
            {mergedCategories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          <select className="input" value={filters.stock} onChange={(e) => onFilterChange("stock", e.target.value)}>
            <option value="all">All Stock States</option>
            <option value="healthy">Healthy</option>
            <option value="low">Low Stock</option>
            <option value="out">Out of Stock</option>
          </select>
          <select className="input" value={filters.sortBy} onChange={(e) => onFilterChange("sortBy", e.target.value)}>
            <option value="newest">Newest</option>
            <option value="quantityDesc">Quantity: High to Low</option>
            <option value="quantityAsc">Quantity: Low to High</option>
            <option value="priceDesc">Price: High to Low</option>
            <option value="priceAsc">Price: Low to High</option>
            <option value="nameAsc">Name: A-Z</option>
            <option value="nameDesc">Name: Z-A</option>
          </select>
        </section>

        {error ? <p className="alert alert-error">{error}</p> : null}
        {success ? <p className="alert alert-success">{success}</p> : null}

        <section className="panel table-panel">
          {isLoading ? (
            <p className="empty">Loading inventory...</p>
          ) : items.length === 0 ? (
            <p className="empty">No inventory items match current filters.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>SKU</th>
                    <th>Category</th>
                    <th>Quantity</th>
                    <th>Price</th>
                    <th>Supplier</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item._id}>
                      <td>{item.name}</td>
                      <td>{item.sku}</td>
                      <td>{item.category}</td>
                      <td>{item.quantity}</td>
                      <td>{money(item.unitPrice)}</td>
                      <td>{item.supplier || "N/A"}</td>
                      <td>
                        <span className={statusClassMap[item.status] || "status"}>{item.status}</span>
                      </td>
                      <td className="actions">
                        <button className="btn btn-ghost" onClick={() => openEditModal(item)}>
                          Edit
                        </button>
                        <button className="btn btn-danger" onClick={() => handleDelete(item._id)}>
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="pagination">
            <button
              className="btn btn-ghost"
              disabled={pagination.page <= 1}
              onClick={() => onFilterChange("page", pagination.page - 1)}
            >
              Previous
            </button>
            <span>
              Page {pagination.page} of {Math.max(1, pagination.totalPages)}
            </span>
            <button
              className="btn btn-ghost"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => onFilterChange("page", pagination.page + 1)}
            >
              Next
            </button>
          </div>
        </section>
      </main>

      {isModalOpen ? (
        <div className="modal-backdrop" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingItem ? "Edit Product" : "Add Product"}</h2>
              <button className="btn btn-ghost" onClick={closeModal}>
                Close
              </button>
            </div>
            <form className="form-grid" onSubmit={handleSave}>
              <label>
                Name
                <input
                  className="input"
                  required
                  value={form.name}
                  onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                />
              </label>
              <label>
                SKU
                <input
                  className="input"
                  required
                  value={form.sku}
                  onChange={(e) => setForm((prev) => ({ ...prev, sku: e.target.value.toUpperCase() }))}
                />
              </label>
              <label>
                Category
                <input
                  className="input"
                  required
                  value={form.category}
                  onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                />
              </label>
              <label>
                Supplier
                <input
                  className="input"
                  value={form.supplier}
                  onChange={(e) => setForm((prev) => ({ ...prev, supplier: e.target.value }))}
                />
              </label>
              <label>
                Quantity
                <input
                  className="input"
                  type="number"
                  min="0"
                  required
                  value={form.quantity}
                  onChange={(e) => setForm((prev) => ({ ...prev, quantity: e.target.value }))}
                />
              </label>
              <label>
                Unit Price
                <input
                  className="input"
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={form.unitPrice}
                  onChange={(e) => setForm((prev) => ({ ...prev, unitPrice: e.target.value }))}
                />
              </label>
              <label>
                Reorder Level
                <input
                  className="input"
                  type="number"
                  min="0"
                  required
                  value={form.reorderLevel}
                  onChange={(e) => setForm((prev) => ({ ...prev, reorderLevel: e.target.value }))}
                />
              </label>
              <div className="modal-actions">
                <button className="btn btn-primary" disabled={isSubmitting} type="submit">
                  {isSubmitting ? "Saving..." : editingItem ? "Update Item" : "Create Item"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default App;
