import { Facebook, Twitter, Linkedin, Instagram, Youtube, ChevronRight, ChevronUp } from 'lucide-react';

const Footer = () => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="w-full flex flex-col mt-auto font-sans">
      {/* Top Blue Section */}
      <div className="bg-[#2D88C8] relative overflow-hidden text-white py-12 px-6 lg:px-12">
        {/* Abstract H watermark background marks */}
        <div className="absolute opacity-10 pointer-events-none -left-10 bottom-10 text-[200px] font-bold leading-none text-white">H</div>
        <div className="absolute opacity-10 pointer-events-none -right-10 top-10 text-[200px] font-bold leading-none text-white">H</div>

        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-10 relative z-10">
          
          {/* Logo & About */}
          <div className="flex flex-col gap-4">
            <div className="bg-white p-2 inline-block w-40 rounded">
              <img 
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuARFCZBwWXvzxQ9SZxa7Uqq74s-KGxyIdJ5LLKE7Drchf_b2gvLmsC2OKH2aKD_lQ4lAVMmnuzT1Da4Y1xpNnfeOJoHsGINkpJ8wG8GM05ZiojF97tSs8cLXsr1SgbAAk0TlIVVr7iUw4xHWCNoSpuiVmnjc9PBFN-QeIB1sQkv1cuJxMU1b5LcUMXmsG89Rx7_ZnNpe3LPU-HgskbnZEI6VsHvuC_20kaPSNUe9S28R1xr_L9ckfBihqL1fZsXZpSAhmTUtQ5EOMY" 
                alt="Hindalco Logo" 
                className="w-full h-auto"
              />
            </div>
            <p className="text-sm mt-2 leading-relaxed">
              <span className="font-bold underline decoration-1 underline-offset-2">An Aditya Birla Group</span> company, 
              <span className="font-bold"> Hindalco</span> is one of the world's largest aluminium rolling and recycling companies, a global leader in copper, and a prominent player in specialty alumina and hydrates.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-lg font-bold mb-4">Quick Links</h3>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3">
              {[
                'Aluminium', 'Copper', 
                'Specialty Alumina', 'Innovation',
                'Planet', 'People',
                'Life @ Hindalco', 'Stories',
                'Investors', 'Industries',
                'Leadership', 'Legacy'
              ].map(link => (
                <a key={link} href="#" className="flex items-center gap-1 text-sm hover:underline hover:opacity-80">
                  <ChevronRight size={14} /> {link}
                </a>
              ))}
            </div>
          </div>

          {/* Contact Us */}
          <div>
            <h3 className="text-lg font-bold mb-4">Contact Us</h3>
            <div className="text-sm space-y-3">
              <p>
                Hindalco Industries Limited,<br/>
                21st Floor, One Unity Center,<br/>
                Senapati Bapat Marg,<br/>
                Prabhadevi,<br/>
                Mumbai - 400013
              </p>
              <p>CIN: L27020MH1958PLC011238</p>
              <p>Tel: 91-22-6947-7000 / 91-22-69477150</p>
              <p>Email: <a href="mailto:hilinvestors@adityabirla.com" className="hover:underline">hilinvestors@adityabirla.com</a></p>
              
              <div className="mt-4">
                <p className="mb-2 font-medium">Follow us on:</p>
                <div className="flex gap-3">
                  <a href="#" className="w-8 h-8 rounded-full border border-white flex items-center justify-center hover:bg-white hover:text-[#2D88C8] transition-colors"><Facebook size={16} /></a>
                  <a href="#" className="w-8 h-8 rounded-full border border-white flex items-center justify-center hover:bg-white hover:text-[#2D88C8] transition-colors"><Twitter size={16} /></a>
                  <a href="#" className="w-8 h-8 rounded-full border border-white flex items-center justify-center hover:bg-white hover:text-[#2D88C8] transition-colors"><Linkedin size={16} /></a>
                  <a href="#" className="w-8 h-8 rounded-full border border-white flex items-center justify-center hover:bg-white hover:text-[#2D88C8] transition-colors"><Instagram size={16} /></a>
                  <a href="#" className="w-8 h-8 rounded-full border border-white flex items-center justify-center hover:bg-white hover:text-[#2D88C8] transition-colors"><Youtube size={16} /></a>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Middle White Brands Section */}
      <div className="bg-white py-6 border-b border-gray-200 overflow-x-auto">
        <div className="max-w-7xl mx-auto px-6 flex items-center gap-8 min-w-max">
          <h3 className="text-[#2D88C8] font-bold text-xl whitespace-nowrap">Our Brands</h3>
          <div className="flex items-center gap-8">
            <span className="text-[#0e7490] font-bold text-2xl flex items-center gap-1">
              <div className="flex items-center gap-1">
                <div className="w-4 h-4 bg-green-500 rounded-tl-lg"></div>
                <div className="w-4 h-4 bg-blue-500 rounded-tr-lg"></div>
              </div>
              ETERNIA<sup className="text-xs">®</sup>
            </span>
            <span className="text-[#15803d] font-bold italic text-xl flex items-center gap-2">
               <div className="w-6 h-6 rounded-full bg-yellow-400 flex items-center justify-center text-black text-xs font-serif italic">:)</div>
               Freshwrapp<sup className="text-xs">®</sup>
            </span>
            <span className="text-[#0e7490] font-bold text-lg">HINDALCO++<br/><span className="text-xs font-normal">Everlast</span></span>
            <span className="text-[#0e7490] font-bold text-lg">HINDALCO++<br/><span className="text-xs font-normal">PrizTec</span></span>
            <span className="text-[#0e7490] font-bold text-lg">HINDALCO++<br/><span className="text-xs font-normal">ecoedge-C</span></span>
            <span className="text-[#0e7490] font-bold text-lg">HINDALCO++<br/><span className="text-xs font-normal">ecoedge-G</span></span>
          </div>
        </div>
      </div>

      {/* Bottom Dark Copyright Section */}
      <div className="bg-[#4a4a4a] text-gray-300 py-4 px-6 text-xs relative">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-center md:justify-start items-center gap-2 md:gap-4">
          <p>Copyright ©2026 Hindalco Industries Ltd.</p>
          <span className="hidden md:inline">|</span>
          <div className="flex flex-wrap gap-2 md:gap-4 justify-center">
            <a href="#" className="hover:text-white transition-colors">Legal disclaimer</a>
            <span className="hidden md:inline">|</span>
            <a href="#" className="hover:text-white transition-colors">Beware of fraudulent job offers</a>
            <span className="hidden md:inline">|</span>
            <a href="#" className="hover:text-white transition-colors">Data Privacy Policy</a>
            <span className="hidden md:inline">|</span>
            <a href="#" className="hover:text-white transition-colors">Sitemap</a>
          </div>
        </div>
        
        <button 
          onClick={scrollToTop}
          className="absolute right-4 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full border border-gray-400 flex items-center justify-center hover:bg-gray-600 transition-colors"
          aria-label="Scroll to top"
        >
          <ChevronUp size={16} />
        </button>
      </div>
    </footer>
  );
};

export default Footer;
