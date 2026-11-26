import {company} from './data.js';
export function validateEnquiry(d){const e={};
if(typeof d.name!=='string'||d.name.trim().length<2||d.name.length>80||/[\x00-\x1f]/.test(d.name))e.name='Enter your name (2–80 characters).';
if(typeof d.email!=='string'||d.email.length>160||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)||/[\x00-\x1f]/.test(d.email))e.email='Enter a valid email address.';
if(typeof d.company!=='string'||d.company.length>100||/[\x00-\x1f]/.test(d.company))e.company='Keep the company name within 100 characters.';
if(typeof d.message!=='string'||d.message.trim().length<10||d.message.length>800||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(d.message))e.message='Describe your requirement in 10–800 characters.';
if(d.adult!==true)e.adult='You must confirm you are 18 years or older.';
if(d.consent!==true)e.consent='Please agree to the processing of your enquiry details.';
return e;}
export function createEmail(d){if(Object.keys(validateEnquiry(d)).length)throw new Error('Invalid enquiry');const body=`Name: ${d.name.trim()}\nEmail: ${d.email.trim()}\nCompany: ${d.company.trim()||'Not specified'}\n\nRequirement:\n${d.message.trim()}\n\nI confirm that I am 18 years or older.`;return{body,url:`mailto:${company.email}?subject=${encodeURIComponent('Paper cup enquiry — Yashica')}&body=${encodeURIComponent(body)}`};}
