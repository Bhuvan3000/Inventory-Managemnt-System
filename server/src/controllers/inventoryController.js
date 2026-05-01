import InventoryItem from "../models/InventoryItem.js";

const buildSort = (sortBy) => {
  switch (sortBy) {
    case "quantityAsc":
      return { quantity: 1 };
    case "quantityDesc":
      return { quantity: -1 };
    case "priceAsc":
      return { unitPrice: 1 };
    case "priceDesc":
      return { unitPrice: -1 };
    case "nameAsc":
      return { name: 1 };
    case "nameDesc":
      return { name: -1 };
    default:
      return { createdAt: -1 };
  }
};

export const getItems = async (req, res) => {
  try {
    const {
      search = "",
      category = "all",
      stock = "all",
      sortBy = "newest",
      page = 1,
      limit = 20
    } = req.query;

    const query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { sku: { $regex: search, $options: "i" } },
        { supplier: { $regex: search, $options: "i" } }
      ];
    }

    if (category !== "all") {
      query.category = category;
    }

    if (stock === "low") {
      query.$expr = { $lte: ["$quantity", "$reorderLevel"] };
    } else if (stock === "out") {
      query.quantity = 0;
    } else if (stock === "healthy") {
      query.$expr = { $gt: ["$quantity", "$reorderLevel"] };
    }

    const numericPage = Number(page) || 1;
    const numericLimit = Number(limit) || 20;
    const skip = (numericPage - 1) * numericLimit;

    const [items, total] = await Promise.all([
      InventoryItem.find(query).sort(buildSort(sortBy)).skip(skip).limit(numericLimit),
      InventoryItem.countDocuments(query)
    ]);

    res.status(200).json({
      data: items,
      pagination: {
        total,
        page: numericPage,
        limit: numericLimit,
        totalPages: Math.ceil(total / numericLimit)
      }
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch items.", error: error.message });
  }
};

export const getItemById = async (req, res) => {
  try {
    const item = await InventoryItem.findById(req.params.id);

    if (!item) {
      return res.status(404).json({ message: "Item not found." });
    }

    return res.status(200).json(item);
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch item.", error: error.message });
  }
};

export const createItem = async (req, res) => {
  try {
    const created = await InventoryItem.create(req.body);
    res.status(201).json(created);
  } catch (error) {
    const statusCode = error.code === 11000 ? 409 : 400;
    res.status(statusCode).json({
      message: error.code === 11000 ? "SKU already exists." : "Failed to create item.",
      error: error.message
    });
  }
};

export const updateItem = async (req, res) => {
  try {
    const existing = await InventoryItem.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: "Item not found." });
    }

    const updates = { ...req.body };
    if (typeof updates.quantity === "number" || typeof updates.reorderLevel === "number") {
      const nextQty = updates.quantity ?? existing.quantity;
      const nextReorder = updates.reorderLevel ?? existing.reorderLevel;
      if (nextQty <= 0) updates.status = "Out of Stock";
      else if (nextQty <= nextReorder) updates.status = "Low Stock";
      else updates.status = "In Stock";
    }

    const updated = await InventoryItem.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true
    });

    return res.status(200).json(updated);
  } catch (error) {
    const statusCode = error.code === 11000 ? 409 : 400;
    return res.status(statusCode).json({
      message: error.code === 11000 ? "SKU already exists." : "Failed to update item.",
      error: error.message
    });
  }
};

export const deleteItem = async (req, res) => {
  try {
    const deleted = await InventoryItem.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Item not found." });
    }

    return res.status(200).json({ message: "Item deleted successfully." });
  } catch (error) {
    return res.status(500).json({ message: "Failed to delete item.", error: error.message });
  }
};

export const getInventoryStats = async (_req, res) => {
  try {
    const items = await InventoryItem.find({}, { quantity: 1, reorderLevel: 1, unitPrice: 1 });

    const totalProducts = items.length;
    const lowStockItems = items.filter((item) => item.quantity <= item.reorderLevel).length;
    const totalUnits = items.reduce((acc, item) => acc + item.quantity, 0);
    const totalValue = items.reduce((acc, item) => acc + item.quantity * item.unitPrice, 0);

    return res.status(200).json({
      totalProducts,
      lowStockItems,
      totalUnits,
      totalValue
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch stats.", error: error.message });
  }
};

export const getCategories = async (_req, res) => {
  try {
    const categories = await InventoryItem.distinct("category");
    return res.status(200).json(categories.sort());
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch categories.", error: error.message });
  }
};
