import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { requireAuth } from "../middleware/requireAuth";

const router = Router();

router.use(requireAuth);

const inviteSchema = z.object({
  email: z.email("Invalid email address"),
  role: z.enum(["MEMBER", "VIEWER"]),
});

async function getRole(userId: number, boardId: number) {
  const m = await prisma.boardMember.findUnique({
    where: { userId_boardId: { userId, boardId } },
  });
  return m ? m.role : null;
}

// List the members of a board (any member can see them)
router.get("/:id/members", async (req, res) => {
  const boardId = Number(req.params.id);
  if (!Number.isInteger(boardId)) {
    res.status(400).json({ error: "Invalid board id" });
    return;
  }

  const role = await getRole(res.locals.userId, boardId);
  if (!role) {
    res.status(404).json({ error: "Board not found" });
    return;
  }

  const members = await prisma.boardMember.findMany({
    where: { boardId },
    include: { user: { select: { id: true, name: true, email: true } } },
  });

  res.json(
    members.map((m) => ({
      userId: m.userId,
      name: m.user.name,
      email: m.user.email,
      role: m.role,
    }))
  );
});

// Invite someone by email (OWNER only)
router.post("/:id/members", async (req, res) => {
  const boardId = Number(req.params.id);
  if (!Number.isInteger(boardId)) {
    res.status(400).json({ error: "Invalid board id" });
    return;
  }

  const role = await getRole(res.locals.userId, boardId);
  if (!role) {
    res.status(404).json({ error: "Board not found" });
    return;
  }
  if (role !== "OWNER") {
    res.status(403).json({ error: "Only the owner can invite people" });
    return;
  }

  const parsed = inviteSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ errors: parsed.error.issues.map((i) => i.message) });
    return;
  }

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (!user) {
    res.status(404).json({ error: "No user with that email. Ask them to sign up first." });
    return;
  }

  const existing = await getRole(user.id, boardId);
  if (existing) {
    res.status(409).json({ error: "That person is already on this board" });
    return;
  }

  await prisma.boardMember.create({
    data: { userId: user.id, boardId, role: parsed.data.role },
  });

  res.status(201).json({
    userId: user.id,
    name: user.name,
    email: user.email,
    role: parsed.data.role,
  });
});

// Remove a member (OWNER only; the owner cannot remove themselves)
router.delete("/:id/members/:userId", async (req, res) => {
  const boardId = Number(req.params.id);
  const targetId = Number(req.params.userId);
  if (!Number.isInteger(boardId) || !Number.isInteger(targetId)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const role = await getRole(res.locals.userId, boardId);
  if (!role) {
    res.status(404).json({ error: "Board not found" });
    return;
  }
  if (role !== "OWNER") {
    res.status(403).json({ error: "Only the owner can remove people" });
    return;
  }
  if (targetId === res.locals.userId) {
    res.status(400).json({ error: "The owner cannot be removed" });
    return;
  }

  const target = await getRole(targetId, boardId);
  if (!target) {
    res.status(404).json({ error: "Member not found" });
    return;
  }

  await prisma.boardMember.delete({
    where: { userId_boardId: { userId: targetId, boardId } },
  });
  res.json({ ok: true });
});

export default router;``