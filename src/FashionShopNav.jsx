import React from 'react';
import {ChevronDown} from 'lucide-react';
import {Link} from 'react-router-dom';
import {clothingCategories} from './services/fashionNavigation';

const matches = (name, expression) => expression.test(name || '');

export default function FashionShopNav({categories = [], onCategory = () => {}, className = ''}) {
  const visible = clothingCategories(categories);
  const roots = visible.filter(item => Number(item.depth || 0) === 0);
  const women = roots.find(item => matches(item.name, /^women|^woman/i));
  const men = roots.find(item => matches(item.name, /^men$|^mens|^man$/i));
  const accessories = roots.find(item => matches(item.name, /accessor/i));
  const menuItems = [...visible].sort((a, b) => Number(a.depth || 0) - Number(b.depth || 0));
  const uniqueItems = menuItems.filter((item, index) => menuItems.findIndex(candidate => (item.id != null && candidate.id === item.id) || candidate.name === item.name) === index);

  return <nav className={`fashion-nav ${className}`} aria-label="Shop navigation">
    <button onClick={() => onCategory('New In')}>New In</button>
    {women && <button onClick={() => onCategory(women.name)}>{women.name}</button>}
    {men && <button onClick={() => onCategory(men.name)}>{men.name}</button>}
    <details className="fashion-nav-dropdown">
      <summary>Clothing <ChevronDown size={11}/></summary>
      <div className="fashion-nav-menu">
        {uniqueItems.length ? uniqueItems.map(item => <button key={item.id || item.name} onClick={event => { onCategory(item.name); event.currentTarget.closest('details')?.removeAttribute('open'); }}>{item.name}</button>) : <span className="fashion-nav-empty">Clothing categories are unavailable.</span>}
      </div>
    </details>
    {accessories && <button onClick={() => onCategory(accessories.name)}>{accessories.name}</button>}
    <Link to="/?view=brands">Brands</Link>
    <button onClick={() => onCategory('Sale')}>Sale</button>
  </nav>;
}
