import tech from "../assets/images/tech.webp";
import productivity from "../assets/images/productivity.webp";
import design from "../assets/images/design.webp";

export const categories = ["All", "Technology", "Productivity", "Design"];

const covers = { tech, productivity, design };
const byCategory = { Technology: tech, Productivity: productivity, Design: design };

export const imageOf = (post) =>
  post.hasImage
    ? `/api/posts?image=${post.id}&v=${encodeURIComponent(post.updatedAt)}`
    : covers[post.cover] || byCategory[post.category];

export const formatDate = (iso) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
