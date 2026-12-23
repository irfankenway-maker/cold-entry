(h)=>{const r=h.rooms.find(q=>q.type==='living').in, a=Math.atan2(r.x1-r.x0,r.z1-r.z0); return [['living',r.x0+.4,1.6,r.z0+.4,a,-.12],['livingL',r.x0+.4,1.6,r.z0+.4,a,-.12,{light:14}]]}
