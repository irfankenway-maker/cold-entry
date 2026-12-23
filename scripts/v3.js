(h)=>{const V=[],d=h.doors[h.front],m=(d.s0+d.s1)/2; V.push(['door',m+.5,1.5,-2.2,-.2,-.08,{light:20}]); V.push(['doorin',m,1.6,2,Math.PI,-.1,{light:20}]); 
const H=h.rooms.find(q=>q.type==='hall'&&q.f===0), st=h.stair; V.push(['stairs',(st.x0+st.x1)/2+(st.x0<.1?.3:-.3),1.6,.4,st.x0<.1?-.1:.1,.15,{light:20}]);
V.push(['top',(st.x0+st.x1)/2+(st.x0<.1?1:-1),h.FH+1.6,st.a+st.run+.6,Math.PI+(st.x0<.1?.35:-.35),-.35,{light:20}]);
for(const k of ['frame_c','frame_d','frame_e','mirror']){const i=h.items.find(i=>i.k===k); if(i)V.push([k,i.x+Math.sin(i.r)*.9,i.y+.3,i.z+Math.cos(i.r)*.9,i.r+Math.PI,0,{light:6}])} return V}
