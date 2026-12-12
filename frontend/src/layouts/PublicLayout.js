import React from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

export default function PublicLayout({ children }) {
  return (
    <div>
      <Navbar />
      <main className="public-main">{children}</main>
      <Footer />
    </div>
  );
}
