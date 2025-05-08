
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

// Pages
import Home from "./pages/Home";
import About from "./pages/About";
import Initiatives from "./pages/Initiatives";
import Team from "./pages/Team";
import Collaborations from "./pages/Collaborations";
import Contact from "./pages/Contact";
import NotFound from "./pages/NotFound";

// Vertical Pages
import Marketing from "./pages/verticals/Marketing";
import Corporate from "./pages/verticals/Corporate";
import Design from "./pages/verticals/Design";
import Events from "./pages/verticals/Events";
import Startups from "./pages/verticals/Startups";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <div className="flex flex-col min-h-screen">
          <Navbar />
          <main className="flex-grow">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/about" element={<About />} />
              <Route path="/initiatives" element={<Initiatives />} />
              <Route path="/team" element={<Team />} />
              <Route path="/collaborations" element={<Collaborations />} />
              <Route path="/contact" element={<Contact />} />
              
              {/* Vertical Routes */}
              <Route path="/verticals/marketing" element={<Marketing />} />
              <Route path="/verticals/corporate" element={<Corporate />} />
              <Route path="/verticals/design" element={<Design />} />
              <Route path="/verticals/events" element={<Events />} />
              <Route path="/verticals/startups" element={<Startups />} />
              
              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
