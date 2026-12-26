import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../../lib/api";
import { useApi } from "../../lib/useApi";
import { categories, imageOf } from "../../lib/posts";
import Status from "../../components/Status";

function PostForm() {
  const { id } = useParams();
  if (!id) return <Editor />;
  return <EditPost key={id} id={id} />;
}

function EditPost({ id }) {
  const { data, loading, error, reload } = useApi(`posts/${encodeURIComponent(id)}`);
  if (loading || error) return <Status loading={loading} error={error} retry={reload} />;
  return <Editor old={data} />;
}

function Editor({ old }) {
  const navigate = useNavigate();
  const [title, setTitle] = useState(old?.title || "");
  const [content, setContent] = useState(old?.content || "");
  const [category, setCategory] = useState(old?.category || "");
  const [status, setStatus] = useState(old?.status || "Published");
  const [image, setImage] = useState(null); // faqat yangi tanlangan rasm yuboriladi
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const preview = image || (old && imageOf(old));

  // Rasm kichraytiriladi, aks holda brauzer xotirasi tez to'ladi
  const pickImage = async (file) => {
    if (!file) return;
    try {
      const bmp = await createImageBitmap(file);
      // Server chegarasiga sig'maguncha o'lcham kichraytiriladi
      for (let width = 900; width >= 300; width -= 200) {
        const k = Math.min(1, width / bmp.width);
        const canvas = document.createElement("canvas");
        canvas.width = bmp.width * k;
        canvas.height = bmp.height * k;
        canvas.getContext("2d").drawImage(bmp, 0, 0, canvas.width, canvas.height);
        let url = canvas.toDataURL("image/webp", 0.8);
        if (!url.startsWith("data:image/webp")) url = canvas.toDataURL("image/jpeg", 0.8);
        if (url.length <= 400_000) {
          setImage(url);
          setError("");
          return;
        }
      }
      setError("This image is too large. Choose a smaller one.");
    } catch {
      setError("This file is not a supported image.");
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api(old ? `posts/${old.id}` : "posts", {
        method: old ? "PUT" : "POST",
        body: { title, content, category, status, image },
      });
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <>
      <h1>{old ? "Edit Post" : "Create New Post"}</h1>
      <p>Fill in the details of your blog post</p>
      <form className="editor" onSubmit={submit}>
        <div className="panel">
          <label>Post Title
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Enter post title..." maxLength={150} required />
          </label>
          <label>Content
            <textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="Write your post here. Start a line with ## to make a heading." maxLength={20000} required />
          </label>
        </div>
        <div>
          <div className="panel">
            <h3>Post Settings</h3>
            <label>Category
              <select value={category} onChange={(e) => setCategory(e.target.value)} required>
                <option value="">Select category</option>
                {categories.slice(1).map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label>Status
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
                <option>Published</option>
                <option>Draft</option>
              </select>
            </label>
          </div>
          <div className="panel">
            <h3>Featured Image</h3>
            {preview && <img src={preview} alt="Preview" />}
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => pickImage(e.target.files[0])} />
          </div>
          {error && <p className="form-error">{error}</p>}
          <button className="btn btn-primary btn-block" disabled={busy}>
            {busy ? "Saving…" : old ? "Save changes" : status === "Draft" ? "Save draft" : "Publish Post"}
          </button>
          <button type="button" className="btn btn-outline btn-block" onClick={() => navigate("/dashboard")}>Cancel</button>
        </div>
      </form>
    </>
  );
}

export default PostForm;
