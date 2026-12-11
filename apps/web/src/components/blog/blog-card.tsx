import { cn } from "@lib/utils";
import { Box } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { Badge } from "../ui/badge";

interface IBlogCard {
  className?: string;
  blog_title: string;
  create_at: string;
  link?: string;
  gist?: string;
  index?: number;
}

const dateFormat = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : dateFormat.format(date);
}

export default function BlogCard({
  className,
  blog_title,
  create_at,
  link,
  gist,
  index = 0,
}: IBlogCard) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: reduceMotion ? 0 : 0.28,
        delay: reduceMotion ? 0 : Math.min(index, 5) * 0.045,
        ease: "easeOut",
      }}
      className={cn(
        className,
        "brutalist-card text-start w-full gap-2 justify-between flex flex-col items-start p-4",
      )}
    >
      <a className="flex gap-3 items-center cursor-pointer scroll-m-20 text-lg font-bold tracking-tight">
        <Box />
        {blog_title}
      </a>
      <div>
        <p className="py-2 leading-relaxed line-clamp-3">{gist}</p>
        <time dateTime={create_at} className="text-sm text-muted-foreground">
          {formatDate(create_at)}
        </time>
      </div>
      <Badge
        variant={"outline"}
        className="border border-dashed border-border font-bold"
      >
        <a
          className="px-2 py-1"
          href={link}
          target="_blank"
          rel="noopener noreferrer"
        >
          Read More
        </a>
      </Badge>
    </motion.div>
  );
}
