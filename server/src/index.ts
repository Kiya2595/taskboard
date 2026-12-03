import express from "express";
import cors from "cors";
import authRouter from "./routes/auth";
import boardsRouter from "./routes/boards";
import membersRouter from "./routes/members";
import itemsRouter from "./routes/items";

const app = express();
const PORT = 4000;

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/auth", authRouter);
app.use("/boards", boardsRouter);
app.use("/boards", membersRouter);
app.use("/", itemsRouter);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});