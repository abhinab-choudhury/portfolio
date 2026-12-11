import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "./index.css";
import HomePage from "@pages/home-page";
import { ThemeProvider } from "@context/index";

import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ProjectsPage } from "@pages/projects-page";
import { ProjectPage } from "@pages/project-page";
import { NotFoundPage } from "@pages/not-found-page";
import { BlogsPage } from "@pages/blogs-page";
import { RouteFocus } from "@components/common/route-focus";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      retry: 2,
    },
  },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <BrowserRouter>
          <RouteFocus />
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/project" element={<ProjectsPage />} />
            <Route path="/project/:projectName" element={<ProjectPage />} />
            <Route path="/blogs" element={<BlogsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </ThemeProvider>
    </QueryClientProvider>
  </StrictMode>,
);
