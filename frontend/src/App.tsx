import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { About } from './pages/About';
import { Home } from './pages/Home';
import { ImageConverter } from './pages/ImageConverter';
import { VideoConverter } from './pages/VideoConverter';

export function App() {
  return (
    <BrowserRouter>
      <div className="flex min-h-screen flex-col bg-[#08090D] text-[#F5F5F5]">
        <Navbar />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/image" element={<ImageConverter />} />
            <Route path="/video" element={<VideoConverter />} />
            <Route path="/about" element={<About />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  );
}

export default App;
