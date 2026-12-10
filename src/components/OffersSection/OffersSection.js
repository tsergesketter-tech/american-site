import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMember } from '../../context/MemberContext';
import CitiCardArt from '../CitiCardArt/CitiCardArt';

const OffersSection = () => {
  const [isPersonalized, setIsPersonalized] = useState(false);
  const { personalized } = useMember();

  // Destination content swapped in after an Austin search. Same card format and voice as
  // the default offers, so it reads as the site's content, not a message to the visitor.
  const austinOffers = [
    {
      id: 'aus-hotels',
      title: 'Austin hotels from $176 a night',
      description: 'Book with AAdvantage Hotels℠ and earn up to 10 miles per dollar, plus Loyalty Points.',
      image: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800&h=500&fit=crop',
      linkText: 'Find hotels',
      linkUrl: '#',
    },
    {
      id: 'aus-vacations',
      title: 'Austin, flight and hotel together',
      description: 'Bundle your trip with American Airlines Vacations℠ and earn miles on the package.',
      image: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&h=500&fit=crop',
      linkText: 'Book now',
      linkUrl: '#',
    },
  ];

  // Fallback offers - displayed until Personalization injects content
  const fallbackOffers = [
    {
      id: 1,
      title: 'Earn up to 90,000 bonus miles',
      description: 'The new Citi® / AAdvantage® Globe™ card is here. Get 60,000 bonus miles after $3,000 in purchases. Terms apply.',
      image: 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=800&h=500&fit=crop',
      linkText: 'Learn more',
      linkUrl: '/credit-cards/aadvantage-citi'
    },
    {
      id: 2,
      title: 'Miles for your business',
      description: 'Earn up to 75,000 bonus miles with the CitiBusiness® / AAdvantage® Platinum Select® card. Terms apply.',
      image: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=800&h=500&fit=crop',
      linkText: 'Explore offer',
      linkUrl: '/credit-cards/business'
    },
    {
      id: 3,
      title: 'Dine your way to more miles',
      description: 'Earn 2,000 AAdvantage® bonus miles after spending $50 by Jan. 7. Terms apply.',
      image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&h=500&fit=crop',
      linkText: 'Join AAdvantage Dining℠',
      linkUrl: '#'
    }
  ];

  // Check if Personalization has injected content
  useEffect(() => {
    const checkPersonalization = () => {
      const contentZone = document.getElementById('sfdcep-offers-zone');
      if (contentZone && contentZone.querySelector('.sfdcep-destinations')) {
        setIsPersonalized(true);
      }
    };

    // Check immediately and observe for changes
    checkPersonalization();

    const observer = new MutationObserver(checkPersonalization);
    const targetNode = document.getElementById('sfdcep-offers-zone');
    if (targetNode) {
      observer.observe(targetNode, { childList: true, subtree: true });
    }

    return () => observer.disconnect();
  }, []);

  const ext = (
    <svg className="inline-block w-[0.8em] h-[0.8em] ml-1 align-baseline" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
    </svg>
  );
  const linkCls = 'text-[#0078d2] hover:underline text-base';
  const OfferLink = ({ url, children }) =>
    url.startsWith('/') ? (
      <Link to={url} className={linkCls}>{children}{ext}</Link>
    ) : (
      <a href={url} className={linkCls}>{children}{ext}</a>
    );
  const colTitle = 'text-[1.6rem] font-light text-[#5b6f82] leading-snug mb-3';

  return (
    <section className="bg-white py-14 offers-section" data-content-zone="offers">
      {/* Salesforce Personalization Content Zone - content injected here */}
      <div id="sfdcep-offers-zone" className="sfdcep-content-zone">
        {/* Personalization will replace this div's contents */}
      </div>

      {/* Fallback content - hidden when personalization is active */}
      {!isPersonalized && (
        <div className="max-w-7xl mx-auto px-4 fallback-offers">
          <h2 className="text-[2rem] font-light text-[#00205b] mb-6">Today's offers</h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-x-8 gap-y-10">
            {(personalized ? [...austinOffers, fallbackOffers[0]] : fallbackOffers).map((offer) => (
              <div key={offer.id}>
                <img src={offer.image} alt="" className="w-full aspect-[2/1] object-cover block" />
                <h3 className={`${colTitle} mt-5`}>{offer.title}</h3>
                <p className="text-base text-[#222] leading-relaxed mb-3">{offer.description}</p>
                <OfferLink url={offer.linkUrl}>{offer.linkText}</OfferLink>
              </div>
            ))}
          </div>

          <div className="mt-14 mb-10 h-px bg-gradient-to-r from-transparent via-gray-300 to-transparent" role="presentation" />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-x-8 gap-y-10">
            <div>
              <h3 className={colTitle}>News and offers</h3>
              <ul className="space-y-2">
                <li><a href="#" className={linkCls}>Use AAdvantage® miles on live events{ext}</a></li>
                <li><a href="#" className={linkCls}>Save on select AAdvantage® gift cards{ext}</a></li>
                <li><a href="#" className={linkCls}>Offers from our partners »</a></li>
              </ul>
            </div>
            <div>
              <h3 className={colTitle}>Plan your next adventure</h3>
              <div className="flex gap-4 items-start">
                <img
                  src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=400&h=300&fit=crop"
                  alt=""
                  className="w-[45%] aspect-[3/2] object-cover block"
                />
                <p className="text-base text-[#222] leading-relaxed">
                  Buy the AAdvantage® miles you need for your next trip.
                  <br />
                  <a href="#" className={`${linkCls} inline-block mt-3`}>View your offer{ext}</a>
                </p>
              </div>
            </div>
            <div>
              <h3 className={colTitle}>Earn bonus miles</h3>
              <div className="flex gap-4 items-start">
                <CitiCardArt name="LINDA WALKER" className="w-[45%] shrink-0" />
                <p className="text-base text-[#222] leading-relaxed">
                  Apply for the Citi® / AAdvantage® card. Terms apply.
                  <br />
                  <Link to="/credit-cards/aadvantage-citi" className={`${linkCls} inline-block mt-3`}>Learn more{ext}</Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default OffersSection;
