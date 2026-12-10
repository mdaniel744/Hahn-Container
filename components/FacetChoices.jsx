import {friendly} from '../lib/facets.mjs';

export const ralColors = {'RAL 3020':'#bb1e10','RAL 5010':'#004f7c','RAL 5013':'#1e3554',
  'RAL 6007':'#303b2d','RAL 7016':'#383e42','RAL 7040':'#9ba4aa','RAL 9010':'#f1ece1'};

export function FacetChoices({name,label,values,value,onChange,all='Alle',color=false}) {
  return <fieldset className={'facet-choices'+(color?' facet-colors':'')}><legend>{label}</legend>
    <div>{(all ? ['',...values] : values).map(v=><label key={v}>
      <input type="radio" name={name} value={v} checked={value===v} onChange={()=>onChange(v)}/>
      <span>{color && v && <i aria-hidden="true" style={ralColors[v]?{background:ralColors[v]}:undefined}/>}
        {v ? friendly(v) : all}</span>
    </label>)}</div>
  </fieldset>;
}
export function FacetSelect({name,label,values,value,onChange}) {
  return <label className="facet-select">{label}
    <select name={name} aria-label={label} value={value || ''} onChange={e=>onChange(e.target.value)}>
      <option value="">Alle</option>{values.map(v=><option key={v} value={v}>{friendly(v)}</option>)}
    </select>
  </label>;
}