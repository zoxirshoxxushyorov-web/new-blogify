import { useApi } from "../../lib/useApi";
import Status from "../../components/Status";
import PostTable from "./PostTable";

function AdminPosts() {
  const { data, loading, error, reload } = useApi("posts?mine=1");

  return (
    <>
      <h1>Posts</h1>
      <p>Manage your blog posts</p>
      <div className="panel">
        {loading || error ? (
          <Status loading={loading} error={error} retry={reload} />
        ) : (
          <PostTable posts={data} onDeleted={reload} />
        )}
      </div>
    </>
  );
}

export default AdminPosts;
