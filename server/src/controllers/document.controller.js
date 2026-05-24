const Document = require("../models/Document.model");
const DocumentVersion = require("../models/DocumentVersion.model");
const Workspace = require("../models/Workspace.model");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { ok, created } = require("../utils/ApiResponse");

const ROLE_RANK = { viewer: 0, member: 1, admin: 2, owner: 3 };

async function loadWorkspaceForUser(workspaceId, userId, minRole = "viewer") {
  const workspace = await Workspace.findById(workspaceId);
  if (!workspace) throw ApiError.notFound("Workspace not found");
  const member = workspace.findMember(userId);
  if (!member)
    throw ApiError.forbidden("You are not a member of this workspace");
  if (ROLE_RANK[member.role] < ROLE_RANK[minRole]) {
    throw ApiError.forbidden(`Requires ${minRole} role`);
  }
  return { workspace, role: member.role };
}

async function loadDocumentForUser(documentId, userId, minRole = "viewer") {
  const doc = await Document.findById(documentId);
  if (!doc) throw ApiError.notFound("Document not found");
  const { workspace, role } = await loadWorkspaceForUser(
    doc.workspace,
    userId,
    minRole,
  );
  return { doc, workspace, role };
}

const listByWorkspace = asyncHandler(async (req, res) => {
  await loadWorkspaceForUser(req.params.workspaceId, req.user.id);

  const docs = await Document.find({ workspace: req.params.workspaceId })
    .select("title createdBy lastEditedBy createdAt updatedAt")
    .populate("lastEditedBy", "name avatar")
    .sort({ updatedAt: -1 });

  return ok(res, { documents: docs });
});

const create = asyncHandler(async (req, res) => {
  const { workspace } = await loadWorkspaceForUser(
    req.params.workspaceId,
    req.user.id,
    "member",
  );

  const doc = await Document.create({
    title: req.body.title || "Untitled",
    workspace: workspace._id,
    createdBy: req.user.id,
    lastEditedBy: req.user.id,
  });

  return created(res, { document: doc }, "Document created");
});

const getOne = asyncHandler(async (req, res) => {
  const { doc, role } = await loadDocumentForUser(req.params.id, req.user.id);
  return ok(res, {
    document: {
      _id: doc._id,
      title: doc.title,
      workspace: doc.workspace,
      createdBy: doc.createdBy,
      lastEditedBy: doc.lastEditedBy,
      updatedAt: doc.updatedAt,
      createdAt: doc.createdAt,
    },
    role,
  });
});

const getPlainText = asyncHandler(async (req, res) => {
  const { doc } = await loadDocumentForUser(req.params.id, req.user.id);
  return ok(res, {
    text: doc.plainText || "",
    updatedAt: doc.updatedAt,
  });
});

const update = asyncHandler(async (req, res) => {
  const { doc } = await loadDocumentForUser(
    req.params.id,
    req.user.id,
    "member",
  );
  if (typeof req.body.title === "string") doc.title = req.body.title;
  doc.lastEditedBy = req.user.id;
  await doc.save();
  return ok(res, { document: doc }, "Document updated");
});

const remove = asyncHandler(async (req, res) => {
  const { doc } = await loadDocumentForUser(
    req.params.id,
    req.user.id,
    "admin",
  );
  await doc.deleteOne();
  await DocumentVersion.deleteMany({ document: doc._id });
  return ok(res, null, "Document deleted");
});

const listVersions = asyncHandler(async (req, res) => {
  await loadDocumentForUser(req.params.id, req.user.id);
  const versions = await DocumentVersion.find({ document: req.params.id })
    .select("plainText savedBy createdAt")
    .populate("savedBy", "name avatar")
    .sort({ createdAt: -1 })
    .limit(50);
  return ok(res, { versions });
});

module.exports = {
  listByWorkspace,
  create,
  getOne,
  getPlainText,
  update,
  remove,
  listVersions,
};
