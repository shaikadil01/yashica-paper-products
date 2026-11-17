export const clamp=n=>Math.max(0,Math.min(1,n));
export function dropFrame(value,a,b){const p=clamp(value),e=p*p*(3-2*p);return{x:a.x+(b.x-a.x)*e,y:a.y+(b.y-a.y)*p,height:a.height+(b.height-a.height)*e,tilt:p===0||p===1?0:-9*Math.sin(Math.PI*p)}}
