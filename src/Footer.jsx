import {ArrowUpRight,Mail,MapPin,Phone} from 'lucide-react';
import {company,products} from './data.js';

export default function Footer({Brand,onContact,onLegal,onStory}) {
  return <footer className="reference-footer" id="footer">
    <div className="footer-shell wrap">
      <div className="footer-hero" data-scroll>
        <div>
          <p className="footer-eyebrow">For cafés, offices, events and everyday service.</p>
          <h2>Your idea.<br/>Our cups.<br/><em>Your next big impression.</em></h2>
        </div>
        <button className="footer-cta" type="button" onClick={onContact}>
          <span>Request an Enquiry</span>
          <span className="footer-cta-icon"><ArrowUpRight size={20}/></span>
        </button>
      </div>

      <div className="footer-directory" data-scroll>
        <div className="footer-about">
          <a className="footer-brand" href="#home" aria-label="Yashica Paper Products home"><Brand/></a>
          <p>Paper cup manufacturers in Bengaluru since December 2010. Plain, branded, multicolour and ripple cups, with custom printing on enquiry.</p>
          <a className="footer-address" href={company.map} target="_blank" rel="noopener noreferrer">
            <MapPin size={16} strokeWidth={1.7} aria-hidden="true"/><span>{company.address}</span>
          </a>
          <span className="footer-gstin">GSTIN (2024 profile): {company.gstin}</span>
        </div>
        <nav className="footer-column" aria-label="Footer company links">
          <h3>Company</h3>
          <a href="#about">About Us</a>
          <a href="#customers">Our Customers</a>
          <a href="#factory">Manufacturing</a>
          <a href="#custom">Custom Printing</a>
          <button type="button" onClick={onContact}>Contact Us</button>
        </nav>
        <nav className="footer-column" aria-label="Footer product links">
          <h3>Our Cup Range</h3>
          {products.map(product=><a key={product.id} href={'#cup-'+product.id}>{product.name}</a>)}
          <a href="#custom">Design a sample</a>
        </nav>
        <div className="footer-column footer-contacts">
          <h3>Management & Enquiries</h3>
          <strong>{company.proprietor}</strong>
          <span className="footer-role">Proprietor · 2024 company profile</span>
          <a href={'tel:'+company.phone}><Phone size={13} aria-hidden="true"/>{company.phone.replace('+91','+91 ')}</a>
          <a href={'tel:'+company.office}><Phone size={13} aria-hidden="true"/>{company.office.replace('+91','+91 ')}</a>
          <a className="footer-email" href={'mailto:'+company.email}><Mail size={13} aria-hidden="true"/>{company.email}</a>
        </div>
      </div>

      <div className="footer-wordmark" aria-hidden="true"><span>YASHICA</span><span>PAPER PRODUCTS</span></div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} {company.name}. All rights reserved.</span>
        <span className="footer-profile-date">Product details sourced from company profile dated {company.profileAsOf}.</span>
        <div className="footer-legal-links">
          <button type="button" onClick={()=>onLegal('Privacy notice')}>Privacy notice</button>
          <button type="button" onClick={()=>onLegal('Website terms')}>Website terms</button>
          <a href={company.map} target="_blank" rel="noopener noreferrer">Directions ↗</a>
        </div>
      </div>
    </div>
  </footer>;
}
