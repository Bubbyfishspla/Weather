SCN.reg('launch',{async build(k,s,L){return[await k.sky(s,L),k.bolts(s,L),k.full(L,`<rect y="${L.hz}" width="${L.W}" height="${L.H}" fill="#8aa"/>`),k.fall(s,L)]}});
