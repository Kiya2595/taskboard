import { useEffect, useState, type FormEvent } from "react";
import { api } from "../api";

type Member = {
  userId: number;
  name: string;
  email: string;
  role: string;
};

export default function MembersPanel({
  boardId,
  isOwner,
}: {
  boardId: number;
  isOwner: boolean;
}) {
  const [members, setMembers] = useState<Member[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"MEMBER" | "VIEWER">("MEMBER");
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    api<Member[]>(`/boards/${boardId}/members`)
      .then(setMembers)
      .catch((err) => setError(err instanceof Error ? err.message : "Something went wrong"));
  }, [boardId]);

  async function invite(e: FormEvent) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;

    try {
      const member = await api<Member>(`/boards/${boardId}/members`, {
        method: "POST",
        body: JSON.stringify({ email: trimmed, role }),
      });
      setMembers((m) => [...m, member]);
      setEmail("");
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  async function remove(member: Member) {
    if (!window.confirm(`Remove ${member.name} from this board?`)) return;

    try {
      await api(`/boards/${boardId}/members/${member.userId}`, { method: "DELETE" });
      setMembers((m) => m.filter((x) => x.userId !== member.userId));
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  return (
    <div className="members">
      <button className="link" onClick={() => setOpen(!open)}>
        {open ? "Hide members" : `Members (${members.length})`}
      </button>

      {open && (
        <div>
          {members.map((m) => (
            <div className="member-row" key={m.userId}>
              <span>
                <strong>{m.name}</strong> <span className="muted">{m.email}</span>
              </span>
              <span className="row">
                <span className="muted">{m.role}</span>
                {isOwner && m.role !== "OWNER" && (
                  <button className="link danger" onClick={() => remove(m)}>
                    Remove
                  </button>
                )}
              </span>
            </div>
          ))}

          {isOwner && (
            <form className="add-form" onSubmit={invite}>
              <input
                type="email"
                placeholder="Invite by email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <select value={role} onChange={(e) => setRole(e.target.value as "MEMBER" | "VIEWER")}>
                <option value="MEMBER">Member</option>
                <option value="VIEWER">Viewer</option>
              </select>
              <button type="submit">Invite</button>
            </form>
          )}

          {error && <p className="error">{error}</p>}
        </div>
      )}
    </div>
  );
}