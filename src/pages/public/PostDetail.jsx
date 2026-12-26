import { Link, useParams } from "react-router-dom";
import { useApi } from "../../lib/useApi";
import { formatDate, imageOf } from "../../lib/posts";
import Status from "../../components/Status";
import PostCard from "../../components/PostCard";
import { ArrowLeft, UserIcon, CalendarIcon } from "../../components/Icons";
import NotFound from "./NotFound";

// "## " bilan boshlangan qator sarlavha bo'ladi. Matn React orqali xavfsiz chiqariladi.
function renderContent(content) {
  return content.split(/\n\s*\n/).map((block, i) => {
    if (!block.startsWith("## ")) return <p key={i} className="lead">{block}</p>;
    const [title, ...rest] = block.slice(3).split("\n");
    return (
      <div key={i}>
        <h2>{title}</h2>
        <p className="lead">{rest.join("\n")}</p>
      </div>
    );
  });
}

function PostDetail() {
  const { id } = useParams();
  const { data: post, loading, error, reload } = useApi(`posts/${encodeURIComponent(id)}`);
  const { data: all } = useApi("posts");

  if (error?.status === 404) return <NotFound />;
  if (loading || error) return <Status loading={loading} error={error} retry={reload} />;

  const related = (all || []).filter((item) => item.id !== post.id).slice(0, 2);

  return (
    <>
      <article className="post-detail">
        <div className="container">
          <Link to="/posts" className="back-link">
            <ArrowLeft size={16} /> Back to Posts
          </Link>

          <div className="article">
            <span className="badge badge-static">{post.category}</span>
            <h1>{post.title}</h1>

            <div className="meta">
              <span>
                <UserIcon size={15} /> {post.author}
              </span>
              <span>
                <CalendarIcon size={15} /> {formatDate(post.createdAt)}
              </span>
            </div>

            <img className="article-img" src={imageOf(post)} alt={post.title} />

            <div className="article-body">{renderContent(post.content)}</div>
          </div>
        </div>
      </article>

      <section className="section section-gray">
        <div className="container related">
          <h2 className="related-title">Related Posts</h2>
          <div className="posts-grid two">
            {related.map((item) => (
              <PostCard key={item.id} post={item} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

export default PostDetail;
