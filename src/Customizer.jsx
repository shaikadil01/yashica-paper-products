import {useState} from 'react';
import {ArrowRight,Box,Pause,Play} from 'lucide-react';
import CupPreview from './CupPreview.jsx';
import {cupCategories,cupOptions,cleanLabel} from './customizer.js';
import {products} from './data.js';

export default function Customizer({onRequest}) {
  const [category,setCategory] = useState('printed');
  const [variantId,setVariantId] = useState('250');
  const [text,setText] = useState('Your Brand Here');
  const [rotation,setRotation] = useState(true);
  const [rotationSpeed,setRotationSpeed] = useState(1);
  const [sample,setSample] = useState({category:'printed',variantId:'250',text:'Your Brand Here'});
  const [status,setStatus] = useState('');

  const chosen = cupOptions[category].find(variant => variant.id === variantId) || cupOptions[category][0];
  const selectedSample = cupOptions[sample.category].find(variant => variant.id === sample.variantId) || cupOptions[sample.category][0];
  const sampleProduct = products.find(product => product.id === sample.category);
  const isPlain = category === 'plain';

  function chooseCategory(next) {
    const available = cupOptions[next];
    setCategory(next);
    if (!available.some(option => option.id === variantId)) {
      setVariantId(available.find(option => option.id === '250')?.id || available[0].id);
    }
    setStatus('');
  }

  function requestSample() {
    onRequest({
      name: sampleProduct.name,
      configuration: `Cup type: ${sampleProduct.name}\nCapacity: ${selectedSample.label}\nPaper specification: ${selectedSample.gsm}\nSample artwork: ${sample.category === 'plain' ? 'Unprinted' : (sample.text || 'Not supplied')}`
    });
  }

  return <section className="design-studio wrap" id="custom" aria-labelledby="studio-heading">
    <div className="studio-copy" data-scroll>
      <span className="studio-kicker">YOUR CUP, YOUR WAY</span>
      <h2 id="studio-heading">Customize<br/><em>Your Cup Here</em></h2>
      <p>Preview artwork using the 2024 reference cup styles. Confirm current sizes with our team.</p>
      <button type="button" className="studio-enquire" onClick={requestSample}>
        Enquire about this design <ArrowRight size={15}/>
      </button>
    </div>

    <div className="studio-form" data-scroll>
      <fieldset>
        <legend>Cup Category</legend>
        <div className="texture-options">
          {cupCategories.map(option => <button type="button" key={option.id}
            aria-pressed={category === option.id}
            className={category === option.id ? 'selected' : ''}
            onClick={() => chooseCategory(option.id)}>
            <i aria-hidden="true" className={'finish-'+option.id}/>{option.label}
          </button>)}
        </div>
      </fieldset>

      <div className="studio-fields">
        <label>Cup Size
          <select value={variantId} onChange={event=>{setVariantId(event.target.value);setStatus('')}}>
            {cupOptions[category].map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
          </select>
        </label>
        <label>Sample Text
          <input value={text} maxLength={36} disabled={isPlain} placeholder={isPlain ? 'Unprinted cup' : 'Enter your brand'}
            onChange={event=>{setText(cleanLabel(event.target.value));setStatus('')}}/>
        </label>
      </div>

      <p className="studio-spec" aria-live="polite">
        <strong>{chosen.label}</strong><span>{chosen.gsm}</span>
        {isPlain && <small>Plain cups are unprinted. Select Branded, Multicolour or Ripple to preview artwork.</small>}
      </p>

      <fieldset className="rotation-controls">
        <legend>3D Cup Rotation Speed</legend>
        <div className="rotation-speed-row">
          <label htmlFor="rotation-speed">Speed <strong>{rotationSpeed.toFixed(2)}×</strong></label>
          <input id="rotation-speed" type="range" min="0.25" max="3" step="0.25" value={rotationSpeed}
            onChange={event=>{setRotationSpeed(Number(event.target.value));setRotation(true)}}
            aria-valuetext={`${rotationSpeed.toFixed(2)} times normal speed`}/>
          <button type="button" className="rotation-toggle" aria-pressed={rotation}
            onClick={()=>setRotation(value=>!value)}>
            {rotation ? <Pause size={14}/> : <Play size={14}/>}{rotation ? 'Pause' : 'Play'}
          </button>
        </div>
        
      </fieldset>

      <button type="button" className="button lime generate" onClick={()=>{
        setSample({category,variantId,text:isPlain?'':text});setStatus('Sample updated');
      }}><Box size={18}/> Generate Sample</button>
      <p className="studio-disclaimer">Illustrative preview only. Confirm details before ordering.</p>
      <span className="studio-status" role="status">{status}</span>
    </div>

    <div className="studio-model">
      <CupPreview texture={sample.category} size={String(selectedSample.ml)} shape={selectedSample.shape} text={sample.text}
        rotating={rotation} rotationSpeed={rotationSpeed}/>
      <div className="pedestal" aria-hidden="true"/>
      <span className="model-caption">{sampleProduct.category} · {selectedSample.label}</span>
    </div>
  </section>;
}
