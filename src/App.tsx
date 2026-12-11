import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import Home from "@/pages/Home";
import Events from "@/pages/Events";
import Programs from "@/pages/Programs";
import Join from "@/pages/Join";
import Gallery from "@/pages/Gallery";
import Kit from "@/pages/Kit";
import Faq from "@/pages/Faq";
import NotFound from "@/pages/NotFound";
import { ErrorBoundary } from "@/components/ErrorBoundary";

const OperatorApp = lazy(() => import("@/operator/OperatorApp"));

const queryClient = new QueryClient();

export default function App() {
  return (
    <ErrorBoundary landmark>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <Routes>
            <Route
              path="/operator/*"
              element={
                <Suspense fallback={<p className="p-10 text-muted">Loading operator mode…</p>}>
                  <OperatorApp />
                </Suspense>
              }
            />
            <Route element={<Layout />}>
              <Route path="/" element={<Home />} />
              <Route path="/events" element={<Events />} />
              <Route path="/programs" element={<Programs />} />
              <Route path="/join" element={<Join />} />
              <Route path="/gallery" element={<Gallery />} />
              <Route path="/kit" element={<Kit />} />
              <Route path="/faq" element={<Faq />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
