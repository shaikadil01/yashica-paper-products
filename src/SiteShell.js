// One shared header and footer for React home and statically rendered pages.
// Links are real URLs so all public pages work even without JavaScript.
import {createElement as h} from 'react';
import {ArrowRight,ArrowUpRight,Search,Menu,X,ChevronDown,Mail,MapPin,Phone} from 'lucide-react';
import {company,products} from './data.js';

export function Brand(){return h('span',{className:'brand-lockup'},
  h('svg',{viewBox:'0 0 60 65','aria-hidden':true},
    h('path',{d:'M13 12Q30 20 48 12L42 48Q30 57 20 48Z',fill:'none',stroke:'currentColor',strokeWidth:2}),
    h('ellipse',{cx:30,cy:11,rx:18,ry:5,fill:'none',stroke:'currentColor',strokeWidth:2}),
    h('path',{d:'M31 37Q31 21 45 23Q44 36 31 37M28 43Q14 41 15 30Q29 31 28 43',fill:'#c5ee73'}),
    h('path',{d:'M16 3C-5 22 4 60 31 60Q48 59 54 40',fill:'none',stroke:'#c5ee73',strokeWidth:4})),
  h('span',null,'YASHICA',h('small',null,'PAPER PRODUCTS')))}

const navLinks=[['/#products','Our Cups'],['/#about','About Us'],['/#customers','Our Customers'],['/capabilities.html','Capabilities'],['/quality.html','Quality'],['/certificates.html','Certificates'],['/#custom','Custom Printing'],['/contact.html','Get in Touch']];
const icon=(Icon,size=16)=>h(Icon,{size,'aria-hidden':true});
const brandLink=(className)=>h('a',{className,href:'/#home','aria-label':'Yashica Paper Products home'},h(Brand));
const externalMap={href:company.map,target:'_blank',rel:'noopener noreferrer'};
const quoteUrl=product=> '/?rfq=1'+(product?'&product='+encodeURIComponent(product):'');
// Intercept only ordinary clicks when the homepage provides a modal callback.
function modalClick(callback,closeMenu=false){return callback||closeMenu?event=>{
  if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  if(closeMenu){const menu=event.currentTarget.closest('details');if(menu)menu.open=false;}
  if(callback){event.preventDefault();callback();}
}:undefined;}
function navItem([href,label],current,closeMenu=false){return h('a',{href,key:href,'aria-current':current===href?'page':undefined,onClick:modalClick(null,closeMenu)},label, label==='Our Cups'&&!closeMenu?icon(ChevronDown,13):null)}
export function Header({current='/',product='',onContact,onSearch}={}){
  return h('header',{className:'site-nav'},brandLink(),
    h('nav',{className:'desktop-nav','aria-label':'Main navigation'},navLinks.map(item=>navItem(item,current))),
    h('div',{className:'nav-actions'},
      h('a',{className:'icon-button',href:'/?search=1','aria-label':'Search products',onClick:modalClick(onSearch)},icon(Search,22)),
      h('a',{className:'button lime nav-enquire',href:quoteUrl(product),onClick:modalClick(onContact)},'Request a Quote ',icon(ArrowRight,15)),
      h('details',{className:'site-mobile-details'},
        h('summary',{className:'icon-button mobile-toggle','aria-label':'Toggle navigation'},h('span',{className:'menu-open-icon'},icon(Menu,24)),h('span',{className:'menu-close-icon'},icon(X,24))),
        h('nav',{className:'mobile-menu','aria-label':'Mobile navigation'},navLinks.map(item=>navItem(item,current,true)),
          h('a',{href:'/portfolio.html',onClick:modalClick(null,true)},'Portfolio'),
          h('a',{href:'/facility.html',onClick:modalClick(null,true)},'Facility'),
          h('a',{href:'/resources.html',onClick:modalClick(null,true)},'Download centre'),
          h('a',{href:'/certificates.html',onClick:modalClick(null,true)},'Certificates'),
          h('a',{href:quoteUrl(product),onClick:modalClick(onContact,true)},'Request a Quote')))));
}
const footerLink=(href,label)=>h('a',{href,key:href},label);
export function Footer({product='',onContact,onLegal}={}){
  return h('footer',{className:'reference-footer',id:'footer'},h('div',{className:'footer-shell wrap'},
    h('div',{className:'footer-hero','data-scroll':true},h('div',null,
      h('p',{className:'footer-eyebrow'},'For cafés, offices, events and everyday service.'),
      h('h2',null,'Your idea.',h('br'),'Our cups.',h('br'),h('em',null,'Your next big impression.'))),
      h('a',{className:'footer-cta',href:quoteUrl(product),onClick:modalClick(onContact)},h('span',null,'Request a Quote'),h('span',{className:'footer-cta-icon'},icon(ArrowUpRight,20)))),
    h('div',{className:'footer-directory','data-scroll':true},
      h('div',{className:'footer-about'},brandLink('footer-brand'),
        h('p',null,'Paper cup manufacturers in Bengaluru since December 2010. Plain, branded, multicolour and ripple cups, with custom printing on enquiry.'),
        h('a',{className:'footer-address',...externalMap},h(MapPin,{size:16,strokeWidth:1.7,'aria-hidden':true}),h('span',null,company.address)),
        h('span',{className:'footer-gstin'},'GSTIN (2024 profile): '+company.gstin)),
      h('nav',{className:'footer-column','aria-label':'Footer company links'},h('h3',null,'Company'),
        [['/#about','About Us'],['/#customers','Our Customers'],['/capabilities.html','Manufacturing'],['/quality.html','Quality & registrations'],['/certificates.html','Certificates'],['/portfolio.html','Portfolio'],['/facility.html','Facility'],['/resources.html','Download centre'],['/#custom','Custom Printing'],['/contact.html','Contact Us']].map(([href,label])=>footerLink(href,label))),
      h('nav',{className:'footer-column','aria-label':'Footer product links'},h('h3',null,'Our Cup Range'),footerLink('/products.html','All products'),
        products.map(p=>footerLink('/products/'+p.id+'.html',p.name)),footerLink('/#custom','Design a sample')),
      h('div',{className:'footer-column footer-contacts'},h('h3',null,'Management & Enquiries'),h('strong',null,company.proprietor),
        h('span',{className:'footer-role'},'Proprietor · 2024 company profile'),
        h('a',{href:'tel:'+company.phone},icon(Phone,13),company.phone.replace('+91','+91 ')),
        h('a',{href:'tel:'+company.office},icon(Phone,13),company.office.replace('+91','+91 ')),
        h('a',{className:'footer-email',href:'mailto:'+company.email},icon(Mail,13),company.email))),
    h('div',{className:'footer-wordmark','aria-hidden':true},h('span',null,'YASHICA'),h('span',null,'PAPER PRODUCTS')),
    h('div',{className:'footer-bottom'},h('span',null,'© '+new Date().getFullYear()+' '+company.name+'. All rights reserved.'),
      h('span',{className:'footer-profile-date'},'Product details sourced from company profile dated '+company.profileAsOf+'.'),
      h('div',{className:'footer-legal-links'},
        h('a',{href:'/privacy.html',onClick:modalClick(onLegal?()=>onLegal('Privacy notice'):null)},'Privacy notice'),
        h('a',{href:'/terms.html',onClick:modalClick(onLegal?()=>onLegal('Website terms'):null)},'Website terms'),
        h('a',externalMap,'Directions ↗')))));
}
