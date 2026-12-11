import { Link } from "react-router-dom";
import { useSeo } from "@lib/seo";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Blocks } from "lucide-react";
import { getBlogs } from "@lib/queries";
import PageShell from "@components/common/page-shell";
import BlogCard from "@components/blog/blog-card";

export function BlogsPage() {
  const {
    data: blogs = [],
    isPending,
    isError,
    refetch,
  } = useQuery({ queryKey: ["blogs"], queryFn: getBlogs });
  useSeo({
    title: "Blogs · Abhinab Choudhury",
    description:
      "Blog posts by Abhinab Choudhury on development, open source, and building software.",
    path: "/blogs",
  });

  return (
    <PageShell>
      <Link className="text-link" to="/">
        <ArrowLeft size={14} aria-hidden="true" /> Home
      </Link>
      <div className="section-heading mt-4">
        <h1 className="flex items-center gap-2 font-extrabold tracking-tight">
          <Blocks className="size-5" aria-hidden="true" /> All blogs
        </h1>
        <span className="font-mono text-xs">{blogs.length} posts</span>
      </div>
      {isError ? (
        <p role="alert" className="py-6">
          Couldn’t load blogs.{" "}
          <button className="underline" onClick={() => refetch()}>
            Try again
          </button>
        </p>
      ) : isPending ? (
        <p role="status" className="py-6">
          Loading blogs…
        </p>
      ) : blogs.length === 0 ? (
        <p className="py-6">Blogs coming soon.</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 my-4 sm:grid-cols-2">
          {blogs.map((blog, index) => (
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
      )}
    </PageShell>
  );
}
