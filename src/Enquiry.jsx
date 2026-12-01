import {useState,useRef,useEffect} from 'react';
import {ArrowRight,ArrowUpRight,Check,Mail,Phone,MapPin} from 'lucide-react';
import {company,products,currentProducts} from './data.js';
const quoteProducts = [...currentProducts,...products];
import {validateEnquiry,createEmail} from './enquiry.js';

const uploadEnabled=import.meta.env.VITE_RFQ_UPLOAD_ENABLED==='true';
const maxAttachment=2*1024*1024;
const allowedAttachment=['application/pdf','image/png','image/jpeg'];
const siteKey=(import.meta.env.VITE_TURNSTILE_SITE_KEY||'').trim(); // PUBLIC key only, not the secret.

function Turnstile({onToken,resetRef}){
  const box=useRef(null);
  useEffect(()=>{
    if(!siteKey) return;
    let removed=false,widget=null;
    const render=()=>{
      if(removed || !box.current || !window.turnstile) return;
      widget=window.turnstile.render(box.current,{
        sitekey:siteKey,action:'enquiry',theme:'light',size:window.innerWidth<500?'compact':'flexible',
        callback:(value)=>onToken(value),
        'expired-callback':()=>onToken(''),
        'error-callback':()=>onToken('')
      });
      resetRef.current=()=>{if(widget!==null && window.turnstile){window.turnstile.reset(widget);onToken('')}};
    };
    const existing=document.querySelector('script[data-yashica-turnstile]');
    if(window.turnstile){render();return()=>{removed=true;resetRef.current=null;if(widget!==null)window.turnstile?.remove(widget)}}
    const script=existing || document.createElement('script');
    if(!existing){
      script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async=true;script.defer=true;script.dataset.yashicaTurnstile='true';
    }
    script.addEventListener('load',render);
    if(!existing) document.head.appendChild(script);
    return()=>{removed=true;script.removeEventListener('load',render);resetRef.current=null;
      if(widget!==null)window.turnstile?.remove(widget)};
  },[onToken,resetRef]);
  return siteKey?<div className="turnstile-container" ref={box} aria-label="Spam protection verification"/>:
    <p className="form-setup-note">Online form submission will be enabled after the site owner configures bot protection. You can still prepare an email below.</p>;
}

export default function Enquiry({requested,onPrivacy}){
  const form=useRef(null),resetCaptcha=useRef(null);
  const [category,setCategory]=useState(''),[attachmentStatus,setAttachmentStatus]=useState('');
  const chosen=quoteProducts.find(p=>p.id===category);
  const [errors,setErrors]=useState({}),[token,setToken]=useState(''),[busy,setBusy]=useState(false),
    [sent,setSent]=useState(null),[notice,setNotice]=useState(''),[draft,setDraft]=useState(null),[copy,setCopy]=useState('');
  useEffect(()=>{if(requested && form.current){
    setCategory(quoteProducts.find(p=>p.name===requested.name)?.id||'');
    form.current.elements.message.value=requested.configuration||`I would like a quote for ${requested.name.toLowerCase()}.`;
    setDraft(null);setSent(null);form.current.elements.message.focus({preventScroll:true});
  }},[requested]);
  function getData(){const f=new FormData(form.current);return {
    name:f.get('name'),email:f.get('email'),company:f.get('company'),message:composeRequirement(f,chosen),
    adult:f.get('adult')==='on',consent:f.get('consent')==='on'
  }}
  function composeRequirement(f,p){
    const variant=p?.variants.find(v=>v.id===f.get('rfqSize'));
    const parts=[p&&'Product: '+p.name,variant&&'Capacity: '+variant.label,f.get('rfqQuantity')&&'Quantity: '+f.get('rfqQuantity'),f.get('rfqDelivery')&&'Delivery: '+f.get('rfqDelivery'),f.get('rfqPhone')&&'Phone: '+f.get('rfqPhone'),f.get('message')].filter(Boolean);
    return parts.join('\n');
  }
  function check(data){const issues=validateEnquiry(data);setErrors(issues);if(Object.keys(issues).length){
    form.current.elements[Object.keys(issues)[0]].focus();return false;
  }return true;}
  async function submit(e){
    e.preventDefault();if(busy)return;
    const data=getData();setSent(null);setDraft(null);setNotice('');setAttachmentStatus('');
    const file=uploadEnabled?form.current.elements.attachment?.files?.[0]:null;
    if(file&&(!allowedAttachment.includes(file.type)||file.size>maxAttachment||!file.size)){setNotice('Choose one PDF, PNG or JPG file, up to 2 MB.');return;}
    if(!check(data))return;
    if(!siteKey){setNotice('The online form is not configured yet. Use the email option below.');return;}
    if(!token){setNotice('Please complete the verification above.');return;}
    setBusy(true);
    try{
      const response=await fetch('/api/enquiry',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({...data,token,website:form.current.elements.website.value}),
        credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(12000)
      });
      const result=await response.json().catch(()=>({}));
      if(!response.ok){
        if(result.errors)setErrors(result.errors);
        setNotice(result.message || 'The enquiry could not be saved. Please try again or use email.');
        return;
      }
      setSent(result.reference || 'received');
      if(file){
        if(!result.uploadGrant){setAttachmentStatus('Your quote was saved, but online attachments are unavailable. Email the file separately with your reference.');}
        else{try{
          const upload=await fetch('/api/rfq-attachment',{method:'POST',headers:{'Content-Type':file.type,Authorization:'Bearer '+result.uploadGrant},body:file,credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(45000)});
          setAttachmentStatus(upload.status===201?'Artwork received securely.':'Quote saved; attachment was not confirmed. Contact us by email with your reference. Do not resubmit the quote.');
        }catch{setAttachmentStatus('Quote saved; attachment was not confirmed. Contact us with your reference before retrying.');}}
      }
      form.current.reset();setCategory('');setErrors({});
    } catch {setNotice('We could not confirm that your enquiry was saved. Check before submitting again, or contact us by email.');}
    finally {setBusy(false);resetCaptcha.current?.();setToken('');}
  }
  function prepareEmail(){if(busy)return;const data=getData();setSent(null);setNotice('');if(!check(data))return;setDraft(createEmail(data));}
  const error=n=>errors[n]&&<span className="error" id={n+'-error'}>{errors[n]}</span>;
  return <section className="enquire wrap" id="enquire">
    <div className="contact-copy"><h2>A good cup<br/>starts with<br/><em>a conversation.</em></h2>
      <p>Tell us what you need. Our team can help with sizes, printing, quantities and a quote.</p>
      <a href={'tel:'+company.phone}><Phone size={18}/> +91 98440 23317</a>
      <a href={'tel:'+company.office}><Phone size={18}/> +91 88675 99367</a>
      <a href={'mailto:'+company.email}><Mail size={18}/> {company.email}</a>
      <a href={company.map} target="_blank" rel="noopener noreferrer"><MapPin size={18}/><span>{company.address}<br/><u>Get directions ↗</u></span></a>
    </div>
    <form ref={form} onSubmit={submit} onChange={()=>{setDraft(null);setCopy('')}} noValidate>
      <span className="eyebrow">ENQUIRIES · 18+</span><h3>Request a Quote</h3>
      <p className="form-note">Share your specifications for a quotation. Submitted details are stored in our enquiry database.</p>
      <div className="field-row">{[['name','Your name',80,'name'],['company','Company (optional)',100,'organization']].map(([n,l,max,ac])=><label key={n}>{l}
        <input name={n} maxLength={max} autoComplete={ac} required={n==='name'} aria-invalid={!!errors[n]} aria-describedby={errors[n]?n+'-error':undefined}/>{error(n)}</label>)}</div>
      <label>Email address<input type="email" name="email" maxLength="160" required autoComplete="email" aria-invalid={!!errors.email} aria-describedby={errors.email?'email-error':undefined}/>{error('email')}</label>
      <div className="rfq-fields"><div className="field-row"><label>Product category<select name="rfqCategory" value={category} onChange={e=>setCategory(e.target.value)}><option value="">Select if known</option><optgroup label="Current product range">

    {currentProducts.map(p => (
      <option value={p.id} key={p.id}>
        {p.name}
      </option>
    ))}

  </optgroup>

  <optgroup label="2024 reference styles (confirm availability)">

    {products.map(p => (
      <option value={p.id} key={p.id}>
        {p.name}
      </option>
    ))}

  </optgroup></select></label><label>Cup capacity<select name="rfqSize" key={category} disabled={!chosen}><option value="">Select if known</option>{chosen?.variants.map(v=><option key={v.id} value={v.id}>{v.label}</option>)}</select></label></div><div className="field-row"><label>Quantity (cups)<input name="rfqQuantity" type="text" inputMode="numeric" maxLength={18} placeholder="e.g. 10000"/></label><label>Delivery location<input name="rfqDelivery" maxLength={80} placeholder="City / PIN code"/></label></div><label>Phone (optional)<input name="rfqPhone" type="tel" maxLength={25} autoComplete="tel"/></label></div>
      <label>Additional requirements<textarea name="message" rows="4" maxLength="550" placeholder="Print artwork, material, special requirements…" aria-invalid={!!errors.message} aria-describedby={errors.message?'message-error':undefined}/>{error('message')}</label>
      <div className="rfq-attachment">{uploadEnabled?<><label>Artwork or specification (optional)<input type="file" name="attachment" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"/></label><p>One PDF, PNG or JPG up to 2 MB. The file is scanned and saved privately only after your enquiry is saved. Do not include ID documents or sensitive personal information.</p></>:<><strong>Have artwork or drawings?</strong><p>Prepare an email draft below, then attach the file in your email app. Online attachments are not enabled yet.</p></>}</div>
      <label className="form-honeypot" aria-hidden="true">Leave this field empty<input name="website" tabIndex={-1} autoComplete="off"/></label>
      <label className="check"><input type="checkbox" name="adult" required aria-describedby={errors.adult?'adult-error':undefined}/><span>I confirm I am 18 years or older.</span></label>{error('adult')}
      <label className="check"><input type="checkbox" name="consent" required aria-describedby={errors.consent?'consent-error':undefined}/><span>I agree to have Yashica process and store my enquiry details and any selected artwork to respond to my request. <button type="button" className="inline-link" onClick={onPrivacy}>Privacy notice</button></span></label>{error('consent')}
      <Turnstile onToken={setToken} resetRef={resetCaptcha}/>
      <button type="submit" className="button navy" disabled={busy||!siteKey}>{busy?'Sending enquiry…':'Request a Quote'} <ArrowRight size={18}/></button>
      {notice&&<p className="form-error-status" role="alert">{notice}</p>}
      {sent&&<div className="email-ready" role="status"><strong><Check size={17}/> Enquiry received successfully.</strong><p>Thank you! Your details were saved. Our team can follow up using the contact information provided.</p>{sent!=='received'&&<span>Reference: {sent}</span>}{attachmentStatus&&<p role="status">{attachmentStatus}</p>}</div>}
      <button type="button" className="inline-link enquiry-email-backup" onClick={prepareEmail}>Prefer email? Prepare an email draft ↗</button>
      {draft&&<div className="email-ready" role="status"><strong><Check size={17}/> Your email draft is ready.</strong>
        <p>No email has been sent yet. Open your email app, attach your artwork or specifications if needed, and press Send.</p>
        <a className="button white" href={draft.url}>Open email app <ArrowUpRight size={17}/></a>
        <button type="button" className="inline-link" onClick={async()=>{try{await navigator.clipboard.writeText(draft.body);setCopy('Copied — paste into your email app.')}catch{setCopy('Copy is unavailable. Select the text below.')}}}>Copy enquiry text instead</button>
        <span>{copy}</span><details><summary>Preview email text</summary><pre>{draft.body}</pre></details>
        <span>Send to {company.email}</span></div>}
    </form>
  </section>;
}
