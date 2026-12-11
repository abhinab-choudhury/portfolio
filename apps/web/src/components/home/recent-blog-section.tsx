import { useQuery } from "@tanstack/react-query";
import { Blocks, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import BlogCard from "@components/blog/blog-card";
import { Button } from "@components/ui/button";
import { getRecentBlogs, type IRecentBlog } from "@lib/queries";

function SkeletonCard({ className }: { className?: string }) {
  return (
    <div
      className={`w-full h-full border border-dashed border-border p-4 animate-pulse ${className ?? ""}`}
    >
      <div className="h-6 bg-muted rounded w-3/4 mb-4" />
      <div className="h-4 bg-muted rounded w-full mb-2" />
      <div className="h-4 bg-muted rounded w-5/6" />
    </div>
  );
}

export default function RecentBlogSection() {
  const { data: recentBlogs = [], isLoading: blogsLoading } = useQuery<
    IRecentBlog[]
  >({
    queryKey: ["recentBlogs"],
    queryFn: () => getRecentBlogs(),
  });

  return (
    <div className="flex flex-col w-full">
      <div className="section-heading">
        <h2 className="flex gap-2 items-center text-xl font-extrabold tracking-tight">
          <Blocks className="w-5 h-5" />
          Recent Blog
        </h2>
        <Button
          variant="outline"
          asChild
          size="sm"
          className="rounded-none border border-dashed border-border text-xs font-bold"
        >
          <Link to="/blogs">
            All blogs <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </Button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-4">
        {blogsLoading
          ? Array.from({ length: 2 }).map((_, i) => <SkeletonCard key={i} />)
          : recentBlogs.map((blog, index) => (
              <BlogCard
                key={blog._id}
                blog_title={blog.title}
                gist={blog.gist}
                link={blog.link}
                create_at={blog.create_at}
                index={index}
              />
            ))}
      </div>
    </div>
  );
}
