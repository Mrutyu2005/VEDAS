import { Outlet } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import ToastNotification from './ToastNotification';

const Layout = () => {
  return (
    <div className="flex flex-col min-h-screen w-full relative overflow-hidden font-sans text-slate-800">

      {/* Global Background Image */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-slate-900 opacity-20 z-10"></div>
        <div
          className="absolute inset-0 bg-cover bg-center bg-fixed z-0"
          style={{ backgroundImage: "url('/images/ChatGPT Image Jul 5, 2026, 10_52_56 PM.png')" }}
        ></div>
      </div>

      <Header />
      <ToastNotification />

      {/* Scrollable Main Area */}
      <div className="flex-1 overflow-y-auto w-full flex flex-col relative z-20">
        <main className="flex-1 w-full px-6 py-8 md:px-10 md:py-10">
          <Outlet />
        </main>
        <Footer />
      </div>

    </div>
  );
};

export default Layout;
