import { useQuery } from "@tanstack/react-query";
import { SocialIcon } from "@repo/icons/react";
import { getSocialLinks, type ISocialLink } from "@lib/queries";

export default function HeroSection() {
  const { data: socialLinks = [], isLoading: socialLoading } = useQuery<
    ISocialLink[]
  >({
    queryKey: ["socialLinks"],
    queryFn: getSocialLinks,
  });

  return (
    <div className="brutalist-card flex flex-col md:flex-row w-full">
      <div className="flex flex-col justify-between p-4 md:border-r md:border-dashed md:border-border">
        <p className="w-full">
          I'm a passionate developer driven by curiosity, creativity, and
          consistency. I specialize in Web2 technologies, and I'm always
          exploring ways to build smarter, faster, and more impactful digital
          products.
        </p>
        <p className="text-muted-foreground text-xs mt-3 font-mono">
          -- Eat. Sleep. Code. Repeat. --
        </p>
        <div className="flex flex-row pt-3 gap-2">
          {socialLoading
            ? Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="w-8 h-8 border border-dashed border-border animate-pulse"
                />
              ))
            : socialLinks.map((link) => (
                <a
                  key={link._id}
                  href={link.url}
                  target="_blank"
                  aria-label={link.name}
                  title={link.name}
                  className="flex items-center justify-center w-10 h-10 bg-white dark:bg-white rounded hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-md transition-all"
                >
                  <SocialIcon
                    name={link.name}
                    url={link.url}
                    className="w-6 h-6"
                  />
                </a>
              ))}
        </div>
      </div>
      <div className="hidden md:flex justify-center items-center p-4 border-t border-dashed border-border md:border-t-0 md:border-l-0">
        <span
          className="text-2xl tracking-widest text-muted-foreground rotate-180"
          style={{
            writingMode: "vertical-lr",
            fontFamily: "'Architects Daughter', cursive",
          }}
        >
          Abhinab
        </span>
      </div>
    </div>
  );
}
