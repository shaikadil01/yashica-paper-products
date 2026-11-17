import {clients,company} from './data.js';

// These are concise display wordmarks, not downloadable official brand identity files.
// Replace with client-approved logos before publishing if exact trademark artwork is needed.
function ClientMark({index}) {
  switch (index) {
    case 0: return <span className="client-mark mark-abb" aria-hidden="true">ABB</span>;
    case 1: return <span className="client-mark mark-coffeeday" aria-hidden="true"><span>café</span><span>coffee day</span></span>;
    case 2: return <span className="client-mark mark-tata" aria-hidden="true"><svg viewBox="0 0 90 62"><ellipse cx="45" cy="30" rx="37" ry="26" fill="currentColor"/><path d="M17 28Q45 19 73 28M45 56V23" stroke="#fff" strokeWidth="10" fill="none" strokeLinecap="round"/></svg><span>TATA</span><small>electronics</small></span>;
    case 3: return <span className="client-mark mark-mercedes" aria-hidden="true"><svg viewBox="0 0 74 74"><circle cx="37" cy="37" r="32" fill="none" stroke="currentColor" strokeWidth="2.5"/><path d="M37 35L37 7L42 37ZM37 35L62 53L40 42ZM37 35L12 53L34 42Z" fill="currentColor" stroke="currentColor" strokeWidth="1"/></svg><span>Mercedes-Benz</span></span>;
    case 4: return <span className="client-mark mark-truevalue" aria-hidden="true"><span>TRUEVALUE</span><small>MARKETING</small></span>;
    case 5: return <span className="client-mark mark-infinite" aria-hidden="true"><span className="infinite-symbol">∞</span><span>infinite</span><small>COMPUTER SOLUTIONS</small></span>;
    case 6: return <span className="client-mark mark-ttd" aria-hidden="true"><svg viewBox="0 0 70 40"><path d="M10 35H60M16 35V24H54V35M20 24L35 6L50 24M28 24V14H42V24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinejoin="round" strokeLinecap="round"/></svg><span>TTD</span><small>TIRUMALA TIRUPATI DEVASTHANAMS</small></span>;
    case 7: return <span className="client-mark mark-club" aria-hidden="true"><span>Club Cabana</span><small>RECREATIONS</small></span>;
    case 8: return <span className="client-mark mark-jindal" aria-hidden="true"><span>JINDAL</span><small>NATURECURE INSTITUTE</small></span>;
    default: return <span className="client-mark mark-himalaya" aria-hidden="true"><span><b>H</b>imalaya</span><small>WELLNESS</small></span>;
  }
}

export default function Customers() {
  return <section className="customers-section" id="customers" aria-labelledby="customers-title">
    <div className="customers-inner wrap">
      <div className="customers-heading" data-scroll>
        <p className="section-kicker">FROM OUR COMPANY PROFILE</p>
        <h2 id="customers-title">Our <em>Customers</em></h2>
        <p>Organisations named in our company profile.</p>
      </div>
      <div className="clients-grid" role="list" aria-label="Customers named in the September 2024 company profile">
        {clients.map((client,index)=><div className="client-tile" role="listitem" key={client} title={client} aria-label={client}>
          <ClientMark index={index}/>
        </div>)}
      </div>
      <p className="customers-source">Names are taken from the {company.profileAsOf} company profile and are not a confirmation of present-day contracts. Marks are illustrative wordmarks; brand names belong to their respective owners.</p>
    </div>
  </section>;
}
