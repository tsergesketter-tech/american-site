import React from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { BookingProvider } from './context/BookingContext';
import Header from './components/Header/Header';
import Hero from './components/Hero/Hero';
import BookingWidget from './components/BookingWidget/BookingWidget';
import OffersSection from './components/OffersSection/OffersSection';
import Footer from './components/Footer/Footer';
import FlightResults from './pages/FlightResults';
import SeatSelection from './pages/SeatSelection';
import Checkout from './pages/Checkout';
import Confirmation from './pages/Confirmation';
import AAdvantageCitiCard from './pages/CreditCards/AAdvantageCitiCard';
import AAdvantageBusinessCard from './pages/CreditCards/AAdvantageBusinessCard';
import Promotions from './pages/Promotions/Promotions';
import IropDemo from './pages/IropDemo/IropDemo';
import RcsSend from './pages/RcsSend/RcsSend';
import Rebook from './pages/Rebook/Rebook';
import { MemberProvider } from './context/MemberContext';
import AAdvantageAccount from './pages/AAdvantage/AAdvantageAccount';
import AustinStays from './pages/AAdvantage/AustinStays';
import ConciergeEdge from './pages/AAdvantage/ConciergeEdge';
import { ChatProvider } from './pages/AAdvantage/agent/ChatProvider';
import GmailSim from './pages/Inbox/GmailSim';
import Replay, { ReplayNotes } from './pages/Replay/Replay';
import PhoneSim from './pages/Phone/PhoneSim';

// The phone simulator is a bare device on a dark stage: no concierge tab over it.
const NotOnPhone = ({ children }) => (useLocation().pathname.startsWith('/phone') ? null : children);

// The IROP demo is a full-bleed, phone-only stage, so it skips the site header/footer.
const SiteChrome = ({ children }) => {
  const { pathname } = useLocation();
  return pathname.startsWith('/irop-demo') || pathname.startsWith('/inbox') || pathname.startsWith('/rebook') || pathname.startsWith('/rcs-send') || pathname.startsWith('/replay') || pathname.startsWith('/backup') || pathname.startsWith('/phone') ? null : children;
};

function App() {
  return (
    <BookingProvider>
      <MemberProvider>
      <ChatProvider>
      <Router>
        <div className="App">
          <SiteChrome><Header /></SiteChrome>
          <Routes>
            <Route path="/" element={
              <>
                <Hero />
                <BookingWidget />
                <AustinStays />
                <OffersSection />
              </>
            } />
            <Route path="/flights" element={<FlightResults />} />
            <Route path="/flights/seats" element={<SeatSelection />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/confirmation" element={<Confirmation />} />
            <Route path="/credit-cards/aadvantage-citi" element={<AAdvantageCitiCard />} />
            <Route path="/credit-cards/business" element={<AAdvantageBusinessCard />} />
            <Route path="/promotions" element={<Promotions />} />
            <Route path="/irop-demo" element={<IropDemo />} />
            <Route path="/rcs-send" element={<RcsSend />} />
            <Route path="/rebook" element={<Rebook />} />
            <Route path="/aadvantage" element={<AAdvantageAccount />} />
            <Route path="/inbox" element={<GmailSim />} />
            <Route path="/replay" element={<Replay />} />
            <Route path="/replay/notes" element={<ReplayNotes />} />
            <Route path="/backup" element={<Replay />} />
            <Route path="/phone" element={<PhoneSim />} />
          </Routes>
          <SiteChrome><Footer /></SiteChrome>
          <NotOnPhone><ConciergeEdge /></NotOnPhone>
        </div>
      </Router>
      </ChatProvider>
      </MemberProvider>
    </BookingProvider>
  );
}

export default App;
