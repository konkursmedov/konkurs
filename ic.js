const P={
trophy:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M17.5 14.2c2.7.3 4.5 2 4.5 4.8"/>',
hourglass:'<path d="M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9"/>',
flag:'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
check:'<circle cx="12" cy="12" r="9"/><path d="m8 12.5 3 3 5-6"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
exit:'<path d="M10 3H5a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h5M16 8l4 4-4 4M20 12H9"/>',
userplus:'<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6M19 8v6M16 11h6"/>',
gear:'<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="6.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/>',
save:'<path d="M5 3h11l4 4v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/>',
gift:'<path d="M4 11h16v10H4zM3 7h18v4H3zM12 7v14"/><path d="M12 7C9 7 8 3.5 10 3.5S12 7 12 7ZM12 7c3 0 4-3.5 2-3.5S12 7 12 7Z"/>',
plus:'<path d="M12 5v14M5 12h14"/>',
copy:'<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h10"/>',
back:'<path d="M15 5l-7 7 7 7"/>',
medal:'<path d="M8 3l4 7 4-7"/><circle cx="12" cy="15" r="6" fill="currentColor" fill-opacity=".25"/><path d="m12 12.2.9 1.9 2.1.3-1.5 1.5.4 2.1-1.9-1-1.9 1 .4-2.1L9 14.4l2.1-.3Z" fill="currentColor"/>'
};
const sprite='<svg width="0" height="0" style="position:absolute" aria-hidden="true">'+Object.entries(P).map(([k,v])=>'<symbol id="i-'+k+'" viewBox="0 0 24 24">'+v+'</symbol>').join('')+'</svg>';
const I=(n,c)=>'<svg class="ic ic-'+n+(c?' '+c:'')+'" viewBox="0 0 24 24"><use href="#i-'+n+'"/></svg>';
module.exports={P,sprite,I};
