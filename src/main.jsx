import React,{useState,useRef,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {LazyMotion,domAnimation,m,useScroll} from 'motion/react';
import {ArrowRight,ArrowUpRight,X,CalendarDays,Users,Cog,Layers} from 'lucide-react';
import Hero from './Hero.jsx';
import Customizer from './Customizer.jsx';
import Enquiry from './Enquiry.jsx';
import ScrollEffects from './ScrollEffects.jsx';
import {Header,Footer} from './SiteShell.js';
import About from './About.jsx';
import Customers from './Customers.jsx';
import B2B from './B2B.jsx';
import {company,products,currentProducts} from './data.js';
import './style.css';
function ProductRender({id}) {

  if (id === 'ice-cream') {
    return (
      <div
        className="product-render range-ice"
        role="img"
        aria-label="Illustrative ice cream cup icon"
      >
        <svg
          viewBox="0 0 120 100"
          width="90"
          height="75"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          aria-hidden="true"
        >
          <path d="M18 43h84L91 87H29Z"/>
          <ellipse cx="60" cy="43" rx="42" ry="8"/>
          <path d="M28 36c-4-16 9-25 22-20 7-15 29-12 33 3 13-1 21 9 16 17"/>
        </svg>

        <small>Illustrative icon</small>
      </div>
    );
  }

  const ripple = id === 'takeaway';

  return (
    <div
      role="img"
      aria-label={
        ripple
          ? 'Illustrative ripple cup render'
          : 'Illustrative beverage cup render'
      }
      className={
        'product-render render-' +
        (ripple ? 'ripple' : 'plain')
      }
    />
  );
}
function Modal({title,children,onClose}){const ref=useRef();useEffect(()=>{const d=ref.current;d.showModal();const previous=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{d.close();document.body.style.overflow=previous}},[]);return <dialog ref={ref} onCancel={onClose} onClick={e=>{if(e.target===ref.current)onClose()}} aria-label={title}><div className="modal-head"><h2>{title}</h2><button className="icon-button" onClick={onClose} aria-label="Close dialog"><X/></button></div>{children}</dialog>}
function ScrollProgress(){const {scrollYProgress}=useScroll();return <m.div className="scroll-progress" style={{scaleX:scrollYProgress}}/>}
function App(){const [search,setSearch]=useState(new URLSearchParams(window.location.search).get('search')==='1'),[query,setQuery]=useState(''),[selected,setSelected]=useState(null),[legal,setLegal]=useState(''),[requested,setRequested]=useState(()=>[...currentProducts,...products].find(p=>p.id===new URLSearchParams(window.location.search).get('product'))||null),[contact,setContact]=useState(new URLSearchParams(window.location.search).get('rfq')==='1'),[story,setStory]=useState(false);const request=p=>{setSelected(null);setRequested({...p});setContact(true)};const matches=currentProducts.filter(p=>(p.name+' '+p.description+' '+p.sizes.join(' ')+' '+p.variants.map(v=>v.label).join(' ')).toLowerCase().includes(query.trim().toLowerCase()));return <LazyMotion features={domAnimation}><ScrollProgress/><ScrollEffects/><a className="skip" href="#products">Skip to products</a><Header onContact={()=>setContact(true)} onSearch={()=>setSearch(true)}/>
<main><Hero onContact={()=>{setRequested(null);setContact(true)}}/><About/><section className="range-section" id="products">

    <div className="range-layout wrap">

      <div className="range-copy" data-scroll>

        <h2>
          Our<br/>
          <em>Cup Range</em>
        </h2>

        <p>
          Paper cups for beverages,
          takeaway service and ice cream.
        </p>

        <span className="short-rule"/>

      </div>

      <div className="product-grid">

        {currentProducts.map(p => (

          <button
            type="button"
            data-scroll
            className="product-card"
            id={'cup-' + p.id}
            key={p.id}
            onClick={() => setSelected(p)}
          >

            <ProductRender id={p.id}/>

            <h3>{p.name}</h3>

            <p className="product-sizes">
              {p.sizeSummary}
            </p>

            <small className="product-profile-hint">
              {p.hint}
            </small>

            <span className="product-detail-link">
              View all sizes
              <ArrowUpRight size={12}/>
            </span>

          </button>

        ))}

      </div>

    </div>

    <p className="range-note">
      3 product categories · Illustrative visuals ·
      Confirm availability and specifications on enquiry.
    </p>

  </section><Customizer onRequest={request}/><section className="manufacturing wrap" id="factory"><img data-scroll src="/images/facility-floor.webp" alt="Paper cup production floor in the supplied company photo collection" loading="lazy"/><div className="manufacturing-copy" data-scroll><h2>Our Manufacturing <em>Strength</em></h2><p>Manufacturing disposable paper cups in Bengaluru since December 2010, with cup sizes and custom printing for different business requirements.</p><div className="manufacturing-stats">{[[CalendarDays,'2010','Established'],[Users,'21','Team members'],[Cog,'10','Automatic machines'],[Layers,'3,200','sq. ft. factory']].map(([Icon,n,l])=><div key={n}><Icon size={29} strokeWidth={1.4}/><strong>{n}</strong><span>{l}</span></div>)}</div><small>Team size, machinery and factory area as listed in the company profile dated 1 September 2024; current figures may differ.</small><p><a className="about-link" href="/capabilities.html">View production specifications <ArrowUpRight size={16}/></a></p></div></section><B2B onContact={()=>{setRequested(null);setContact(true)}}/><Customers/></main><Footer onContact={()=>setContact(true)} onLegal={setLegal}/>
{contact&&<Modal title="Request a Quote" onClose={()=>setContact(false)}><Enquiry requested={requested} onPrivacy={()=>{setContact(false);setLegal('Privacy notice')}}/></Modal>}
{story&&<Modal title="Our story" onClose={()=>setStory(false)}><div className="legal-copy"><p>Established in December 2010, Yashica Paper Products manufactures disposable paper cups in Bengaluru. Our range includes hot and cold beverage cups, takeaway cups and ice cream paper cups.</p><p>We make cups for hot and cold beverages, with capacities and paper specifications suited to different serving needs.</p><p>{company.address}</p><button className="button lime" onClick={()=>{setStory(false);setContact(true)}}>Talk to our team <ArrowRight size={16}/></button></div></Modal>}
{selected && (

    <Modal
      title={selected.name}
      onClose={() => setSelected(null)}
    >

      <div className="product-detail">

        <ProductRender id={selected.id}/>

        <div>

          <p>{selected.description}</p>

          <h3>Available capacities</h3>

          <div className="size-chips">

            {selected.variants.map(v => (
              <span key={v.id}>
                {v.label}
              </span>
            ))}

          </div>

          <p className="fineprint">
            Confirm GSM, materials, printing options
            and availability when ordering.
          </p>

          <button
            className="button navy"
            onClick={() => request(selected)}
          >
            Request a quote
            <ArrowUpRight size={18}/>
          </button>

        </div>

      </div>

    </Modal>

  )}
{search&&<Modal title="Find your cup" onClose={()=>{setSearch(false);setQuery('')}}><label className="search-field">Search by type, size or material<input autoFocus value={query} onChange={e=>setQuery(e.target.value.slice(0,100))} maxLength="100" placeholder="Try ripple, 250, plain…"/></label><div className="search-results">{matches.map(p=><button key={p.id} onClick={()=>{setSearch(false);setSelected(p)}}><ProductRender id={p.id}/><span>{p.name}<small>{p.category} · Multiple sizes</small></span><ArrowUpRight size={20}/></button>)}{!matches.length&&<p>No matching cups. Try a cup type or capacity.</p>}</div></Modal>}
{legal&&<Modal title={legal} onClose={()=>setLegal('')}><div className="legal-copy">{legal==='Privacy notice'?<><p>The enquiry builder is for people aged 18 or older. Its checkbox is a self-declaration, not identity verification. We do not request your date of birth or identity documents.</p><p>When you submit the online enquiry form, your name, email, optional company, phone, product details, quantity, delivery location and requirement are sent to a Netlify function and stored in Neon PostgreSQL for Yashica to respond. Cloudflare Turnstile checks for spam. If you choose the separate email draft instead, it is not sent to this database until you separately submit the online form. You can ask {company.email} about access or deletion.</p><p>Emails you send are handled by Yashica and email providers. Stored website enquiries are accessible only through private database administration. Please do not include sensitive information. See the privacy notice for retention and deletion information.</p><p>Optional artwork is scanned by an approved service and stored privately in Cloudflare R2 only if you choose an attachment and online uploads are enabled. Otherwise, you may send it separately by email. See the <a href="/privacy.html">full privacy notice</a> for details.</p><p>The site uses Netlify, Neon, Cloudflare Turnstile and Google Fonts. They may receive technical information such as an IP address or request headers. No advertising or analytics scripts are included in the supplied website.</p></>:<><p>This website presents Yashica Paper Products and its paper cup ranges. Product information and factory figures are based on the supplied September 2024 company profile.</p><p>Hero, product and café renders are illustrative. Facility and portfolio photographs are from the supplied company collection; dates and specific units are not confirmed. Confirm the final size, GSM, print, quantity, pricing, delivery and availability directly with the company before ordering.</p><p>Submitting an online enquiry stores your form details for follow-up, and a separate email draft does not send automatically. Neither creates an order, quotation or purchase agreement. Product and client brand names belong to their respective owners.</p><p>Enquiries through the builder require an 18+ self-declaration.</p></>}</div></Modal>}
</LazyMotion>}
createRoot(document.getElementById('root')).render(<App/>);
