import {ArrowUpRight} from 'lucide-react';
import {company} from './data.js';

// Company history and site photographs are from the September 2024 profile/portfolio.
export default function About() {
  return <section className="about-section wrap" id="about" aria-labelledby="about-title">
    <div className="about-text" data-scroll>
      <p className="section-kicker">ABOUT US <span aria-hidden="true"/></p>
      <h2 id="about-title">Paper cups, <em>made with purpose.</em></h2>
      <p>Based in Bengaluru since {company.established}, Yashica Paper Products manufactures disposable paper cups for hot and cold beverages.</p>
      <p>Our range covers everyday plain cups, custom-printed designs, multicolour finishes and ripple cups — with practical options for cafés, offices, events and businesses.</p>
      <a className="about-link" href="#factory">Explore our manufacturing <ArrowUpRight size={16} aria-hidden="true"/></a>
      <div className="about-microfacts" aria-label="Company highlights">
        <span><strong>Since 2010</strong> Bengaluru</span>
        <span><strong>Custom prints</strong> Available on enquiry</span>
      </div>
    </div>
    <figure className="about-photo" data-scroll>
      <img src="/images/exterior.webp" alt="Exterior of the Yashica Paper Products manufacturing building, from the supplied company portfolio" loading="lazy"/>
      <figcaption>Yashica Paper Products · Bengaluru</figcaption>
    </figure>
  </section>;
}
