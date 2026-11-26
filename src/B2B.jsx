import {ArrowUpRight,ArrowRight,CheckCircle2,FileText,Factory,ShieldCheck} from 'lucide-react';

const pages=[
  {
    url:'/capabilities.html',
    eyebrow:'Capabilities & products',
    title:'Specifications first, with a cleaner decision path.',
    desc:'Materials, machinery, capacities and product-range detail presented in a procurement-friendly layout.',
    bullets:['Cup categories and size guidance','Factory profile and production references','Clear route to request a quote'],
    img:'facility-floor',
    icon:Factory
  },
  {
    url:'/quality.html',
    eyebrow:'Quality & compliance',
    title:'Quality references with clear scope.',
    desc:'Registrations and supplier references are separated clearly so buyers can review what belongs to Yashica and what belongs to suppliers.',
    bullets:['Udyam, GST, FSSAI and KSPCB references','Scope notes without overclaiming','Fast access to supporting pages'],
    img:'facility-machine',
    icon:ShieldCheck
  },
  {
    url:'/certificates.html',
    eyebrow:'Certificates page',
    title:'Every certificate in one dedicated section.',
    desc:'A separate document page presents every supplied certificate preview and keeps the original PDF available for review.',
    bullets:['All supplied certificate files included','Preview image plus PDF download','No invented details added'],
    img:'sample-brand',
    icon:FileText
  }
];

export default function B2B({onContact}){
  return <section className="b2b-story wrap" id="capabilities" aria-labelledby="b2b-heading">
    <div className="b2b-heading editorial" data-scroll>
      <div>
        <p className="section-kicker">ESSENTIAL SECTIONS</p>
        <h2 id="b2b-heading">Built for <em>buyers, teams and repeat orders.</em></h2>
        <p>Instead of a card wall, the section now reads like a guided B2B story — clearer hierarchy, stronger imagery and direct paths to the most important pages.</p>
      </div>
      <button className="button navy" onClick={onContact}>Request a Quote <ArrowRight size={16}/></button>
    </div>

    <div className="story-stack" aria-label="Key business sections">
      {pages.map(({url,eyebrow,title,desc,bullets,img,icon:Icon},index)=><a key={url} href={url} className="story-panel" data-scroll>
        <div className="story-panel-media">
          <img src={'/images/'+img+'.webp'} alt="" loading="lazy"/>
          <span className="story-panel-index">0{index+1}</span>
        </div>
        <div className="story-panel-copy">
          <p className="story-panel-eyebrow"><Icon size={16} strokeWidth={1.8}/>{eyebrow}</p>
          <h3>{title}</h3>
          <p>{desc}</p>
          <ul>
            {bullets.map(item=><li key={item}><CheckCircle2 size={15} strokeWidth={2}/><span>{item}</span></li>)}
          </ul>
          <span className="story-panel-link">Explore section <ArrowUpRight size={18}/></span>
        </div>
      </a>)}
    </div>
  </section>;
}
