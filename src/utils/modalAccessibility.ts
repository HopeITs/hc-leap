import {useEffect,useRef,type RefObject} from 'react';

const focusable='button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

export function useModalAccessibility(ref:RefObject<HTMLElement|null>,open:boolean,onClose?:()=>void){
  const closeRef=useRef(onClose);closeRef.current=onClose;
  useEffect(()=>{
    if(!open)return;
    const previous=document.activeElement instanceof HTMLElement?document.activeElement:null;
    const priorOverflow=document.body.style.overflow;document.body.style.overflow='hidden';
    const focus=()=>{const nodes=Array.from(ref.current?.querySelectorAll<HTMLElement>(focusable)??[]);(nodes[0]??ref.current)?.focus();};
    const frame=requestAnimationFrame(focus);
    const keydown=(event:KeyboardEvent)=>{
      if(event.key==='Escape'&&closeRef.current){event.preventDefault();closeRef.current();return;}
      if(event.key!=='Tab'||!ref.current)return;
      const nodes=Array.from(ref.current.querySelectorAll<HTMLElement>(focusable)).filter(node=>node.offsetParent!==null);
      if(!nodes.length){event.preventDefault();ref.current.focus();return;}
      const first=nodes[0],last=nodes[nodes.length-1];
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
      else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
    };
    document.addEventListener('keydown',keydown);
    return()=>{cancelAnimationFrame(frame);document.removeEventListener('keydown',keydown);document.body.style.overflow=priorOverflow;previous?.focus();};
  },[open,ref]);
}
