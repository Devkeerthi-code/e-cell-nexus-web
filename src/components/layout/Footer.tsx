
import { NavLink } from "react-router-dom";
import { Instagram, Linkedin, Mail, Phone, X, Twitter } from "lucide-react";

const Footer = () => {
  const currentYear = new Date().getFullYear();
  
  return (
    <footer className="bg-black text-white pt-16 pb-8">
      <div className="container mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 mb-12">
          <div>
            <div className="flex items-center gap-4 mb-6">
              <img 
                src="/lovable-uploads/0b82d4a4-4489-4c88-9b5b-f8126c241dce.png" 
                alt="E-Cell Logo" 
                className="h-14 w-14" 
              />
              <div className="flex flex-col">
                <h3 className="text-xl font-poppins font-medium">E-CELL</h3>
                <p className="text-gray-400 font-poppins font-light text-sm">
                  Kindle. Create. Incubate.
                </p>
              </div>
            </div>
            <div className="flex gap-4">
              <a href="https://www.instagram.com/ecell_rvce/?hl=en" target="_blank" rel="noopener noreferrer" className="social-icon hover:scale-105 transition-transform">
                <Instagram className="w-5 h-5 text-white" />
              </a>
              <a href="https://www.linkedin.com/company/entrepreneurship-cell-rvce/posts/?feedView=all" target="_blank" rel="noopener noreferrer" className="social-icon hover:scale-105 transition-transform">
                <Linkedin className="w-5 h-5 text-white" />
              </a>
              <a href="https://twitter.com/ecell_rvce" target="_blank" rel="noopener noreferrer" className="social-icon hover:scale-105 transition-transform">
                <X className="w-5 h-5 text-white" />
              </a>
              <a href="https://www.facebook.com/ecellrvce" target="_blank" rel="noopener noreferrer" className="social-icon hover:scale-105 transition-transform">
                <Twitter className="w-5 h-5 text-white" />
              </a>
            </div>
          </div>
          
          <div>
            <h4 className="text-lg font-poppins font-medium mb-6">Quick Links</h4>
            <ul className="space-y-3">
              <li><NavLink to="/" className="text-gray-400 hover:text-white transition font-poppins font-light">Home</NavLink></li>
              <li><NavLink to="/about" className="text-gray-400 hover:text-white transition font-poppins font-light">About Us</NavLink></li>
              <li><NavLink to="/initiatives" className="text-gray-400 hover:text-white transition font-poppins font-light">Initiatives</NavLink></li>
              <li><NavLink to="/team" className="text-gray-400 hover:text-white transition font-poppins font-light">Team</NavLink></li>
              <li><NavLink to="/collaborations" className="text-gray-400 hover:text-white transition font-poppins font-light">Collaborations</NavLink></li>
              <li><NavLink to="/contact" className="text-gray-400 hover:text-white transition font-poppins font-light">Contact</NavLink></li>
            </ul>
          </div>
          
          <div>
            <h4 className="text-lg font-poppins font-medium mb-6">Contact Us</h4>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <Mail size={18} className="text-ecell-blue flex-shrink-0" />
                <a href="mailto:ecell@example.com" className="text-gray-400 hover:text-white transition font-poppins font-light">ecell@example.com</a>
              </div>
              <div className="flex items-center gap-3">
                <Phone size={18} className="text-ecell-blue flex-shrink-0" />
                <a href="tel:+1234567890" className="text-gray-400 hover:text-white transition font-poppins font-light">+1 (234) 567-890</a>
              </div>
            </div>
          </div>
        </div>
        
        <div className="pt-8 border-t border-gray-800 text-center text-gray-500">
          <p className="font-poppins font-light">© {currentYear} Entrepreneurship Cell. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
