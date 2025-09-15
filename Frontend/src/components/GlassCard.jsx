import React from 'react';

const GlassCard = ({ children, className = '', hover = false }) => (
  <div className={`
    backdrop-blur-md bg-white/10 border border-white/20 rounded-xl shadow-lg
    ${hover ? 'hover:bg-white/15 hover:scale-105 transition-all duration-300' : ''}
    ${className}
  `}>
    {children}
  </div>
);

export default GlassCard;