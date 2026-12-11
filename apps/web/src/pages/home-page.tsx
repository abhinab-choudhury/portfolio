import { useEffect } from "react";
import Navbar from "@components/layout/navbar";
import HeroSection from "@components/home/hero-section";
import OpenSourceSection from "@components/home/open-source-section";
import ExperienceSection from "@components/home/experience-section";
import ProjectsSection from "@components/home/projects-section";
import RecentBlogSection from "@components/home/recent-blog-section";
import Footer from "@components/layout/footer";

function App() {
  useEffect(() => {
    document.title = "Abhinab Choudhury · Developer";
  }, []);

  return (
    <div className="page-shell">
      <Navbar />
      <main tabIndex={-1} className="w-full outline-none">
        <h1 className="sr-only">Abhinab Choudhury — Developer portfolio</h1>
        <HeroSection />
        <OpenSourceSection />
        <ExperienceSection />
        <ProjectsSection />
        <RecentBlogSection />
      </main>
      <Footer />
    </div>
  );
}

export default App;
