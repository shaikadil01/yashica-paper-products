import {ArrowUpRight,MapPin,CalendarDays,Factory} from 'lucide-react';
import {company} from './data.js';

export default function About() {
  return <section className="about-section wrap" id="about" aria-labelledby="about-title">
    <div className="about-text" data-scroll>
      <p className="section-kicker">ABOUT US <span aria-hidden="true"/></p>
      <h2 id="about-title">Paper cups, <em>made with purpose.</em></h2>
      <p>Based in Bengaluru since {company.established}, Yashica Paper Products manufactures disposable paper cups for hot and cold beverages.</p>
      <p>Our range covers plain, custom-printed, multicolour and ripple cups for cafés, offices, events, distributors and bulk buyers.</p>
      <div className="about-fact-rail" aria-label="Company highlights">
        <div><CalendarDays size={18} strokeWidth={1.8}/><span><strong>Since 2010</strong> Established in Bengaluru</span></div>
        <div><Factory size={18} strokeWidth={1.8}/><span><strong>10 automatic machines</strong> As listed in the 2024 profile</span></div>
        <div><MapPin size={18} strokeWidth={1.8}/><span><strong>Bidarahalli address</strong> Bengaluru, Karnataka</span></div>
      </div>
      <a className="about-link" href="/facility.html">Explore our facility <ArrowUpRight size={16} aria-hidden="true"/></a>
    </div>
    <figure className="about-photo" data-scroll>
      <img src="/images/facility-exterior.webp" alt="Exterior of the Yashica Paper Products manufacturing building, from the supplied company portfolio" loading="lazy"/>
      <figcaption>Yashica Paper Products · Bengaluru</figcaption>
    </figure>
  </section>;
}
