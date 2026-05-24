const express = require("express");

const controller = require("../controllers/document.controller");
const validate = require("../middleware/validate.middleware");
const { requireAuth } = require("../middleware/auth.middleware");
const {
  createDocumentSchema,
  updateDocumentSchema,
} = require("../validators/document.validator");

// Single-document router (mounted at /api/documents)
const documentRouter = express.Router();
documentRouter.use(requireAuth);
documentRouter.get("/:id", controller.getOne);
documentRouter.get("/:id/plain-text", controller.getPlainText);
documentRouter.patch("/:id", validate(updateDocumentSchema), controller.update);
documentRouter.delete("/:id", controller.remove);
documentRouter.get("/:id/versions", controller.listVersions);

// Workspace-scoped router (mounted at /api/workspaces/:workspaceId/documents)
const workspaceDocsRouter = express.Router({ mergeParams: true });
workspaceDocsRouter.use(requireAuth);
workspaceDocsRouter.get("/", controller.listByWorkspace);
workspaceDocsRouter.post(
  "/",
  validate(createDocumentSchema),
  controller.create,
);

module.exports = { documentRouter, workspaceDocsRouter };
