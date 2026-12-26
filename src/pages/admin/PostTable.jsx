import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../lib/api";
import { formatDate } from "../../lib/posts";

function PostTable({ posts, limit, onDeleted }) {
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState("");

  const remove = async (id) => {
    if (!window.confirm("Delete this post?")) return;
    setBusy(id);
    setError("");
    try {
      await api(`posts/${id}`, { method: "DELETE" });
      onDeleted();
    } catch (err) {
      setError(err.message);
    }
    setBusy(null);
  };

  if (!posts.length) return <p>No posts yet. Create your first one.</p>;

  return (
    <div className="table-wrap">
      {error && <p className="form-error" role="alert">{error}</p>}
      <table>
        <thead>
          <tr><th>Title</th><th>Category</th><th>Date</th><th>Status</th><th>Actions</th></tr>
        </thead>
        <tbody>
          {posts.slice(0, limit).map((p) => (
            <tr key={p.id}>
              <td data-label="Title">{p.title}</td>
              <td data-label="Category">{p.category}</td>
              <td data-label="Date">{formatDate(p.createdAt)}</td>
              <td data-label="Status">{p.status}</td>
              <td data-label="Actions">
                <Link to={`/dashboard/edit/${p.id}`}>Edit</Link>
                <button className="del" disabled={busy === p.id} onClick={() => remove(p.id)}>
                  {busy === p.id ? "Deleting…" : "Delete"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default PostTable;
