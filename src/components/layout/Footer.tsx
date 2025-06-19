import React from "react";
import { NavLink } from "react-router-dom";
import { Instagram, Linkedin, Mail, Phone, Youtube } from "lucide-react";
import XLogo from "@/components/ui/XLogo";

const Footer = () => {
  const currentYear = new Date().getFullYear();
  return (
    <footer className="bg-black text-white pt-16 pb-8">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 mb-12">
          <div>
            <div className="flex items-center gap-4 mb-8">
              <img src="/lovable-uploads/ecell-logo.png" alt="E-Cell Logo" className="h-16 w-16" />
              <div className="flex flex-col">
                <h3 className="text-xl font-poppins font-semibold">E-CELL RVCE</h3>
                <p className="text-gray-400 font-poppins text-sm">
                  Kindle. Create. Incubate.
                </p>
              </div>
            </div>
            <div className="flex gap-6">
              <a 
                href="https://www.instagram.com/ecell_rvce/?hl=en" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="hover:text-ecell-blue transition-colors"
              >
                <Instagram className="w-6 h-6" />
              </a>
              <a 
                href="https://www.linkedin.com/company/entrepreneurship-cell-rvce/posts/?feedView=all" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="hover:text-ecell-blue transition-colors"
              >
                <Linkedin className="w-6 h-6" />
              </a>
              <a 
                href="https://twitter.com/ecell_rvce" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="hover:text-ecell-blue transition-colors"
              >
                <XLogo className="w-5 h-5" />
              </a>
              <a 
                href="https://youtube.com/@e-cellrvce" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="hover:text-ecell-blue transition-colors"
              >
                <Youtube className="w-6 h-6" />
              </a>
            </div>
          </div>
          
          <div>
            <h4 className="text-lg font-poppins font-semibold mb-6">Quick Links</h4>
            <ul className="space-y-4">
              <li><NavLink to="/" className="text-gray-400 hover:text-white transition font-poppins">Home</NavLink></li>
              <li><NavLink to="/about" className="text-gray-400 hover:text-white transition font-poppins">About Us</NavLink></li>
              <li><NavLink to="/initiatives" className="text-gray-400 hover:text-white transition font-poppins">Initiatives</NavLink></li>
              <li><NavLink to="/team" className="text-gray-400 hover:text-white transition font-poppins">Team</NavLink></li>
              <li><NavLink to="/collaborations" className="text-gray-400 hover:text-white transition font-poppins">Collaborations</NavLink></li>
              <li><NavLink to="/contact" className="text-gray-400 hover:text-white transition font-poppins">Contact</NavLink></li>
            </ul>
          </div>
          
          <div>
            <h4 className="text-lg font-poppins font-semibold mb-6">Contact Us</h4>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <Mail className="w-5 h-5 text-ecell-blue flex-shrink-0" />
                <a 
                  href="mailto:e_cell@rvce.edu.in" 
                  className="text-gray-400 hover:text-white transition font-poppins"
                >
                  e_cell@rvce.edu.in
                </a>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-ecell-blue flex-shrink-0 mt-1" />
                <div className="text-gray-400 font-poppins">
                  +91 6265673155<br />
                  +91 8237521779
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div className="pt-8 border-t border-gray-800 text-center text-gray-500">
          <p className="font-poppins">© {currentYear} E-Cell RVCE. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
