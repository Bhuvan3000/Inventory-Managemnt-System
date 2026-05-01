import { Router } from "express";
import {
  createItem,
  deleteItem,
  getCategories,
  getInventoryStats,
  getItemById,
  getItems,
  updateItem
} from "../controllers/inventoryController.js";

const router = Router();

router.get("/", getItems);
router.get("/stats", getInventoryStats);
router.get("/categories", getCategories);
router.get("/:id", getItemById);
router.post("/", createItem);
router.put("/:id", updateItem);
router.delete("/:id", deleteItem);

export default router;
