import { useState } from "react";
import { NavLink } from "react-router-dom";
import { Menu, X, Youtube, Instagram, Linkedin } from "lucide-react";
import XLogo from "@/components/ui/XLogo";

const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const navItems = [
    { name: "HOME", path: "/" },
    { name: "ABOUT US", path: "/about" },
    { name: "EVENTS", path: "/initiatives" }, 
    { name: "TEAM", path: "/team" },
    { name: "COLLABORATIONS", path: "/collaborations" },
    { name: "CONTACT US", path: "/contact" },
  ];

  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);

  return (
    <header className="fixed top-0 left-0 right-0 z-50">
      <div className="bg-black/90 backdrop-blur-sm">
        <nav className="container mx-auto px-4 flex items-center justify-between py-6">
          <div className="flex items-center gap-4">
            <NavLink to="/" className="flex items-center">
              <img 
                src="/lovable-uploads/ecell-logo.png" 
                alt="E-Cell Logo" 
                className="h-16 w-16" 
                onError={(e) => {
                  console.error("Failed to load E-Cell logo");
                  e.currentTarget.src = "/placeholder.svg";
                }}
              />
            </NavLink>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-8">
            {navItems.map((item) => (
              <NavLink
                key={item.name}
                to={item.path}
                className={({ isActive }) =>
                  `nav-item ${isActive ? "text-white after:w-full" : "text-gray-300"}`
                }
              >
                {item.name}
              </NavLink>
            ))}
          </div>

          {/* Social Icons */}
          <div className="hidden md:flex items-center gap-6">
            <a 
              href="https://www.instagram.com/ecell_rvce/?hl=en" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="text-white hover:text-ecell-blue transition-colors"
              aria-label="Instagram"
            >
              <Instagram className="w-6 h-6" />
            </a>
            <a 
              href="https://www.linkedin.com/company/entrepreneurship-cell-rvce/posts/?feedView=all" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="text-white hover:text-ecell-blue transition-colors"
              aria-label="LinkedIn"
            >
              <Linkedin className="w-6 h-6" />
            </a>
            <a 
              href="https://twitter.com/ecell_rvce" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="text-white hover:text-ecell-blue transition-colors"
              aria-label="X (formerly Twitter)"
            >
              <XLogo className="w-5 h-5" />
            </a>
            <a 
              href="https://youtube.com/@e-cellrvce" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="text-white hover:text-ecell-blue transition-colors"
              aria-label="YouTube"
            >
              <Youtube className="w-6 h-6" />
            </a>
          </div>

          {/* Mobile Menu Button */}
          <button className="md:hidden text-white" onClick={toggleMenu} aria-label="Toggle Menu">
            {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </nav>
      </div>

      {/* Mobile Navigation */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-50 bg-black flex flex-col pt-20 px-4 md:hidden animate-fade-in">
          <div className="flex flex-col gap-6 items-center">
            {navItems.map((item) => (
              <NavLink
                key={item.name}
                to={item.path}
                className={({ isActive }) =>
                  `text-lg ${isActive ? "text-white" : "text-gray-300"}`
                }
                onClick={() => setIsMenuOpen(false)}
              >
                {item.name}
              </NavLink>
            ))}
          </div>

          <div className="mt-8 flex justify-center gap-6">
            <a 
              href="https://www.instagram.com/ecell_rvce/?hl=en" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="text-white hover:text-ecell-blue transition-colors"
              aria-label="Instagram"
            >
              <Instagram className="w-6 h-6" />
            </a>
            <a 
              href="https://www.linkedin.com/company/entrepreneurship-cell-rvce/posts/?feedView=all" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="text-white hover:text-ecell-blue transition-colors"
              aria-label="LinkedIn"
            >
              <Linkedin className="w-6 h-6" />
            </a>
            <a 
              href="https://twitter.com/ecell_rvce" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="text-white hover:text-ecell-blue transition-colors"
              aria-label="X (formerly Twitter)"
            >
              <XLogo className="w-5 h-5" />
            </a>
            <a 
              href="https://youtube.com/@e-cellrvce" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="text-white hover:text-ecell-blue transition-colors"
              aria-label="YouTube"
            >
              <Youtube className="w-6 h-6" />
            </a>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
