// Every picture of the trailer's storyboard, in the words of src/cine.js. Take them with: node scripts/story.mjs OUT_DIR scripts/trailer/scenes.mjs [scene names]. The times are in shots.json.
export default [
  { name: "street-a", set: "{seed:7,time:'night',sky:'rain',late:false}", shots: [
    ["a01","only(...R.team.list);put(T(0),R.front.x+4,-6,-1.2,{y:-.5,hold:\"low\",clip:\"walk\"});;only();me(0,-30,0);T('me').away=true;await settle(2)","{p:[h.W/2+9,6.5,-9.5],at:[h.W/2-6,2.2,1],fov:44}"],
    ["b01","put(T(0),R.front.x+0.9,-0.55,-1.2,{y:R.me.y});put(T(1),R.front.x+1.6,-0.7,-1.4,{y:R.me.y});put(T(2),R.front.x+2.3,-0.8,-1.5,{y:R.me.y,hold:\"low\"});only(...R.team.list);me(R.front.x-0.8,-0.7,1.2);await settle(1)","{p:[R.front.x-2.6,1.2,-2.6],at:[R.front.x+0.8,1.3,-0.6],fov:38}"],
    ["b04","R.me.yaw=0;me(R.front.x,-0.95,0,{});await settle(.5)","{pov:'me',fov:62}"],
    ["b07","put(T(0),R.front.x+1.5,-0.7,-1.5,{y:R.me.y,hold:'low'});put(T(1),R.front.x+2.2,-0.8,-1.5,{y:R.me.y,hold:'low'});put(T(2),R.front.x+2.9,-0.9,-1.5,{y:R.me.y,hold:'low'});me(R.front.x-1.5,-0.7,1.5);await settle(.6);{const D=R.front;D.d.off=true;D.off=true;st.turn?.(D.id,1.5);V.event('boom',{D,x:D.x,y:D.y+1.1,z:D.z,dir:[0,0,-1]});await settle(.09)}","{p:[R.front.x-3.4,1.1,-4.2],at:[R.front.x+0.5,1.3,-0.4],fov:42}"]
  ] },
  { name: "storm-a", set: "{seed:7,time:'night',sky:'storm',late:false}", shots: [
    ["a10","only(...R.team.list);put(T(0),R.front.x-3,-5.2,.5,{y:-.5,hold:\"low\",clip:\"walk\",t:1});put(T(1),R.front.x-4.4,-5.9,.5,{y:-.5,hold:\"low\",clip:\"walk\",t:9});put(T(2),R.front.x-5.6,-6.7,.5,{y:-.5,hold:\"low\",clip:\"walk\",t:17});me(R.front.x-2,-4.2,.4);await settle(1)","{p:[R.front.x-6.5,0.35,-9],at:[R.front.x-0.5,3.4,0],fov:46}"]
  ] },
  { name: "flats-a", set: "{seed:2200003,time:'night',sky:'rain',late:false}", shots: [
    ["a02","only();me(0,-1,0);T('me').away=true;await settle(1)","{p:[-7,2.5,-13],at:[h.W/2,1,0],fov:50}"]
  ] },
  { name: "airn-a", set: "{seed:3100002,time:'night',sky:'rain',late:false,change:some}", shots: [
    ["a03","only();me(h.W/2,-9,0);T('me').away=true;await settle(1)","{p:[21,1.1,13.2],at:[8,1.4,17.5],fov:46,ex:1.5}"],
    ["c20","only(...R.team.list);put(T(0),16,15,-1.57,{y:0,clip:\"walk\",t:4});put(T(1),17.6,16,-1.4,{y:0,clip:\"walk\",t:14});put(T(2),19,14.4,-1.7,{y:0,clip:\"walk\",t:24});me(14.6,16.4,-1.5,{y:0});await settle(.8)","{p:[10.5,0.7,15],at:[17,1.2,15.6],fov:42,ex:1.5}"],
    ["c26","only(A(0));put(A(0),8.6,4.6,3.0,{y:0,clip:'stand',hold:'up'});me(8.55,.6,.0,{y:0,nvg:false});await settle(.5)","{pov:'me',body:1,fov:66}"],
    ["c19","put(T(0),12,4,-1,{y:0});put(T(1),13.5,5,-1.2,{y:0});put(T(2),15,3.6,-1.4,{y:0});me(10.6,3,-1.2,{y:0});await settle(.8);fire(T(0));","{p:[7.2,1.0,2.4],at:[12.6,1.2,4.2],fov:44,ex:1.5}"]
  ] },
  { name: "mrtn-a", set: "{seed:2900002,time:'night',late:false}", shots: [
    ["a04","only();me(h.W/2,-9,0);T('me').away=true;await settle(1)","{p:[2.2,1.5,14.6],at:[16,1.3,16.4],fov:50}"],
    ["c15","only(...R.team.list);put(T(0),11,14.6,-1.57,{y:0,clip:\"walk\",t:4});put(T(1),12.4,13.6,-1.5,{y:0,clip:\"walk\",t:14});put(T(2),13.8,15,-1.6,{y:0,clip:\"walk\",t:24});me(9.8,13.6,-1.57,{y:0});await settle(.8)","{p:[6.2,.55,14.9],at:[12,1.25,14.2],fov:42}"]
  ] },
  { name: "gasn-a", set: "{seed:2800004,time:'night',sky:'rain',late:false}", shots: [
    ["a06","only(A(0));put(A(0),4.2,1.3,3.0,{y:0,hold:'low',clip:'stand',headYaw:.3});await settle(1)","{p:[2.6,1.5,-2.7],at:[4.3,1.45,1.3],fov:30}"],
    ["a09","only(...R.team.list);put(T(0),6,-9.5,2.7,{y:h.gy,hold:\"low\",clip:\"walk\",t:3});put(T(1),7.4,-8.4,2.8,{y:h.gy,hold:\"low\",clip:\"walk\",t:12});put(T(2),5,-7.6,2.7,{y:h.gy,hold:\"low\",clip:\"walk\",t:22});me(6.6,-6.6,2.8);await settle(.8)","{p:[8,.25,-13.4],at:[6.1,1.35,-8.5],fov:40}"]
  ] },
  { name: "street2-b", set: "{seed:7,time:'night',sky:'rain',late:false,change:lit}", shots: [
    ["c02","only(T(0),T(1));put(T(0),R.front.x+.1,1.0,-0.1,{y:0});put(T(1),R.front.x-.2,-.4,.1,{y:R.front.y});await settle(1);fire(T(0))","{p:[R.front.x-.45,1.45,2.9],at:[R.front.x+.1,1.35,.9],fov:40}"]
  ] },
  { name: "rest-b", set: "{seed:2600003,time:'night',sky:'clear',late:false,change:lit}", shots: [
    ["c06","only(A(0),T(0));put(A(0),1.1,5.4,2.2,{y:0});put(T(0),4.6,2.4,-.9,{y:0});T('me').away=true;await settle(.8);fire(A(0))","{p:[.5,1.75,6.6],at:[3.2,1.15,3.2],fov:46}"]
  ] },
  { name: "school-b", set: "{seed:3000002,time:'night',late:false,change:some}", shots: [
    ["c21","only(...R.team.list);put(T(0),13,7.4,1.57,{y:0,clip:\"run\",t:3});put(T(1),11.4,8.1,1.57,{y:0,clip:\"run\",t:11});put(T(2),9.6,7.3,1.57,{y:0,clip:\"run\",t:18});T('me').away=true;await settle(.6)","{p:[16.6,.7,7.9],at:[11,1.25,7.6],fov:46}"],
    ["c22","only(...R.team.list);put(T(0),4.6,12.2,-.6,{y:0});put(T(1),6.4,13.4,.4,{y:0});put(T(2),6,11,-1.6,{y:0});me(4.2,13.8,.1,{y:0});await settle(.8)","{p:[9.6,2.9,10.0],at:[5,.9,13],fov:52}"]
  ] },
  { name: "mall-b", set: "{seed:3200002,time:'night',late:false,change:some}", shots: [
    ["c23b","only(T(0),A(0));put(T(0),17.4,2.6,1.4,{y:0});put(A(0),21.4,3.4,-1.6,{y:0});await settle(.6);fire(T(0))","{p:[21.9,1.6,4.5],at:[18,1.2,2.6],fov:48}"]
  ] },
  { name: "flatd-c", set: "{seed:200005,time:'night',sky:'fog',late:false,change:lit}", shots: [
  ] },
  { name: "slum-c", set: "{seed:1900003,time:'evening',late:false}", shots: [
    ["c27","only(...R.team.list);put(T(0),6.7,-1.2,.3,{y:h.gy});put(T(1),8,-1.6,-.4,{y:h.gy});put(T(2),9.3,-1.7,-1.2,{y:h.gy});me(5.4,-1,.9,{y:h.gy});await settle(.7)","{p:[2.2,.5,-2.2],at:[7.4,1.3,-1.2],fov:48}"]
  ] },
  { name: "suburb-c", set: "{seed:1300004,time:'night',sky:'rain',late:false,change:lit}", shots: [
    ["c28","only(...R.team.list);put(T(0),8.4,-4.6,-.3,{y:h.gy,clip:\"crouch\",t:3});put(T(1),9.8,-5.6,-.3,{y:h.gy,clip:\"crouch\",t:13});put(T(2),11.2,-6.4,-.4,{y:h.gy,clip:\"crouch\",t:23});me(7.3,-3.4,0,{y:h.gy});await settle(.7)","{p:[13.6,.45,-9.6],at:[7.8,1.9,-1.5],fov:46}"]
  ] },
  { name: "bung-c", set: "{seed:800003,time:'night',late:false,change:(h)=>{lit(h);noTv(h)}}", shots: [
    ["c04","only(A(0));put(A(0),9.6,2.8,-.6,{y:0,clip:'cower',hold:'none'});await settle(.35)","{p:[8.6,1.1,4.6],at:[9.6,1.0,2.8],fov:36}"]
  ] },
  { name: "guns-c", set: "{seed:7,time:'night',sky:'rain',late:false}", shots: [
    ["d-gun-carbine","await table(kit('carbine'),{p:[R.front.x-5,1.5,-7],yaw:.6,gain:2.4})",""],
    ["d-gun-singa","await table(kit('singa'),{p:[R.front.x-5,1.5,-7],yaw:.6,gain:2.4})",""],
    ["d-gun-remora","await table(kit('remora'),{p:[R.front.x-5,1.5,-7],yaw:.6,gain:2.4})",""],
    ["d-gun-halberd","await table(kit('halberd'),{p:[R.front.x-5,1.5,-7],yaw:.6,gain:2.4})",""],
    ["d-gun-falk7","await table(kit('falk7'),{p:[R.front.x-5,1.5,-7],yaw:.6,gain:2.4})",""],
    ["d-gun-auto12","await table(kit('auto12'),{p:[R.front.x-5,1.5,-7],yaw:.6,gain:2.4})",""]
  ] },
  { name: "street3-d", set: "{seed:7,time:'night',sky:'rain',late:false,change:lit}", shots: [
    ["b02","dim(.2);only(T(1),T(2));put(T(1),R.front.x+1.6,-.7,-1.4,{y:R.me.y,hold:'low'});put(T(2),R.front.x+2.5,-.8,-1.4,{y:R.me.y,hold:'low'});T('me').away=true;await settle(1)","{p:[R.front.x+.72,R.me.y+1.66,-1.02],at:[R.front.x+1.6,R.me.y+1.64,-.7],fov:26,ex:1.2}"],
    ["c01","only(A(0));const D=R.front;D.d.off=true;D.off=true;put(A(0),R.front.x+.1,3.4,3.14,{y:0});me(R.front.x,.35,0,{y:0,nvg:false});V.eye.go('me');await settle(.5);FX.boom(D.x,1.1,.3,[0,0,1],.9);await settle(.3);fire(null)","{pov:'me',fov:66,keep:1,ex:1.5}"],
    ["e08","only();me(0,-30,0);T('me').away=true;await settle(1)","{p:[h.W/2+13,1.2,-7.5],at:[h.W/2-6,4.2,-1],fov:40,ex:.8}"]
  ] },
  { name: "storm3-d", set: "{seed:7,time:'night',sky:'storm',late:false}", shots: [
    ["c30","only(...R.team.list);put(T(0),R.front.x-3,-5.2,.5,{y:-.5,hold:\"low\",clip:\"walk\",t:1});put(T(1),R.front.x-4.4,-5.9,.5,{y:-.5,hold:\"low\",clip:\"walk\",t:9});put(T(2),R.front.x-5.6,-6.7,.5,{y:-.5,hold:\"low\",clip:\"walk\",t:17});me(R.front.x-2,-4.2,.4);await settle(1);V.event('bolt',{v:1,wait:1,a:3.6});","{p:[R.front.x-10,1,-9],at:[R.front.x+2,3.6,0],fov:50,dt:.03,n:4}"]
  ] },
  { name: "gas3-d", set: "{seed:2800004,time:'night',sky:'rain',late:false}", shots: [
    ["a08","only(...R.team.list);put(T(0),R.front.x-0.9,-1.0,1.35,{y:R.me.y,hold:\"aim\"});put(T(1),R.front.x-1.9,-1.1,1.35,{y:R.me.y,hold:\"aim\"});put(T(2),R.front.x-3,-1.2,1.35,{y:R.me.y});await settle(1)","{p:[R.front.x-0.1,R.me.y+1.35,-1.9],at:[R.front.x-0.55,R.me.y+1.28,-1.0],fov:32,ex:1.3}"],
    ["a07","only(R.team.list[0]);put(T(0),R.front.x-0.9,-1.0,1.35,{y:R.me.y,hold:'low'});me(R.front.x-2.2,-1,1.3,{});await settle(1.2)","{p:[R.front.x-0.35,R.me.y+1.72,-1.55],at:[R.front.x-0.9,R.me.y+1.66,-1.0],fov:30,ex:1.3}"],
    ["a05","only();me(h.W/2,-20,0);T('me').away=true;await settle(1.5)","{p:[-3.5,.8,-13.5],at:[7,2.3,-2],fov:48}"]
  ] },
  { name: "rest3-d", set: "{seed:2600003,time:'night',sky:'clear',late:false}", shots: [
    ["c05","only(...R.team.list);put(T(0),5.7,2.4,.2,{y:0});put(T(1),6.6,1.5,.6,{y:0});put(T(2),5.5,.9,-.3,{y:0});T('me').away=true;await settle(.8)","{p:[7.7,1.0,5.6],at:[6.1,1.25,1.6],fov:46}"]
  ] },
  { name: "diner3-d", set: "{seed:2700002,time:'night',late:false,kit:kit('shotgun')}", shots: [
    ["c34","only(A(0));put(A(0),4.9,3.4,1.5,{y:0});me(8.2,3.4,-1.57,{y:0,nvg:false});V.eye.go('me');await settle(.45);fire(null)","{pov:'me',fov:66,keep:1}"]
  ] },
  { name: "hotel3-d", set: "{seed:1000003,time:'night',sky:'rain',way:'roof',late:false}", shots: [
    ["c11b","","(()=>{const m=R.me;return{p:[m.x+1.9,m.y-.6,m.z+2.4],at:[m.x-.1,m.y+.9,m.z],fov:46,ex:1.6}})()"]
  ] },
  { name: "school3-e", set: "{seed:3000002,time:'night',late:false,change:some}", shots: [
    ["c24","only(A(0));put(A(0),22.6,3.4,1.9,{y:0});me(18.9,4.6,1.7,{y:0,nvg:false});V.eye.go('me');await settle(.45);fire(null)","{pov:'me',body:1,fov:66,keep:1}"]
  ] },
  { name: "flat3-e", set: "{seed:200005,time:'night',sky:'fog',late:false,change:lit}", shots: [
    ["c25","only(...R.team.list);put(T(0),4.4,-.8,1.57,{y:h.gy,clip:\"run\",t:3});put(T(1),3,-.7,1.57,{y:h.gy,clip:\"run\",t:11});put(T(2),1.6,-.85,1.57,{y:h.gy,clip:\"run\",t:18});T('me').away=true;await settle(.5)","{p:[7.4,1.0,-.75],at:[3,1.15,-.7],fov:46}"]
  ] },
  { name: "bung3-e", set: "{seed:800003,time:'night',late:false,change:(h)=>{lit(h);noTv(h)}}", shots: [
    ["c03","only(A(0));put(A(0),10,2.6,-1.5,{y:0,clip:'scared',hold:'low'});T('me').away=true;await settle(.6);V.event('flash',{x:9.5,y:.35,z:3.3});await settle(.02)","{p:[11.6,1.2,4.9],at:[9.4,1.1,2.8],fov:56,white:.12}"],
    ["c32","only(A(0));put(A(0),10.8,3.4,-1.57,{y:0});R.me.focus.e=1;R.me.focus.on=true;R.me.ads=1;me(7.6,3.4,1.57,{y:0,nvg:false});V.eye.go('me');await settle(.6);fire(A(0));fire(null)","{pov:'me',fov:50,keep:1}"]
  ] },
  { name: "shield-e", set: "{seed:2200003,time:'night',late:false,change:lit}", shots: [
    ["c18","only(A(0));const q=h.rooms[0];put(A(0),2.4,5.6,3.1,{y:0});me(2.3,1.6,.02,{y:0,nvg:false});const X=R.me.tools;R.me.at=1;X.on='shield';X.shield=true;X.up=1;X.hp=9;V.eye.go('me');V.event('shield',{on:true});await settle(.7);for(const a of[[2.42,1.5,2.2],[2.2,1.62,2.2]])V.event('shieldhit',{hp:7,at:a,dir:[0,0,-1]});fire(A(0),4)","{pov:'me',fov:66,keep:1}"]
  ] },
  { name: "range-f", set: "{seed:2590001,time:'night',series:'relax',late:false,team:false,kit:kit('falk41')}", shots: [
    ["d02","me(4,3.6,0,{y:0,nvg:false});V.eye.go('me');R.me.ads=1;await settle(.5);fire(null)","{pov:'me',fov:40,keep:1}"],
    ["d03","T('me').away=true","(()=>{const b=R.range.list.find(b=>b.b==='paper'||b.b==='plate')||R.range.list[0];return{p:[b.x+.7,1.5,b.z-1.7],at:[b.x,1.45,b.z+.4],fov:44}})()"]
  ] },
  { name: "kill-f", set: "{seed:2503001,time:'night',late:false,team:false,kit:kit('halberd')}", shots: [
    ["d04","await play(5)","(()=>{V.eye.go('above');for(let i=0;i<90;i++){V.eye.real=.05;V.eye.place(.05,st.cam)}return{pov:'above'}})()"]
  ] },
  { name: "flat4-g", set: "{seed:200005,time:'night',late:false,change:lit}", shots: [
    ["c39","only(A(0));const D=R.doors.list.filter(d=>!d.d.ext&&d.d.open<.05)[0];me(D.x-D.ox*.8,D.z-D.oz*.8,Math.atan2(D.ox,D.oz),{y:0,nvg:false});put(A(0),D.x+D.ox*1.9,D.z+D.oz*1.7,Math.atan2(-D.ox,-D.oz)+.5,{y:0,hold:'low',clip:'stand'});V.eye.go('me');await settle(.3);R.me.tools.peek();const c=R.me.tools.cam;c.t=1;c.pitch=.45;await settle(.3);return [D.x,D.z,D.ox,D.oz,V.lensOn]","{pov:'me',fov:66}"]
  ] },
  { name: "rest4-g", set: "{seed:2600003,time:'night',sky:'clear',late:false}", shots: [
    ["c07","only(T(0));T('me').away=true;const w=h.windows[0],x=(w.s0+w.s1)/2;put(T(0),x+.2,-1.0,0,{y:h.gy});await settle(.6);w.broken=true;V.event('smash',{w,dir:[0,0,1],through:true,first:true,x,y:1.4,z:w.at});await settle(.1);fire(T(0))","(()=>{const w=h.windows[0],x=(w.s0+w.s1)/2;return{p:[x-.5,1.5,1.9],at:[x+.15,1.45,0],fov:58}})()"]
  ] },
  { name: "tie4-g", set: "{seed:800003,time:'night',late:false,change:lit}", shots: [
    ["c36","only(T(0),A(0));put(A(0),9.4,3.2,1.2,{y:0,clip:'down',hold:'tied',mode:'tied'});put(T(0),8.9,2.5,.7,{y:0,clip:'crouch',hold:'low'});T('me').away=true;await settle(5);const g=R.gear;g.chem(T(0));for(let i=0;i<60;i++)g.step?.(1/60);await settle(.2)","{p:[11.4,1.0,5.2],at:[9.2,.55,2.9],fov:42}"]
  ] },
  { name: "town6-i", set: "{seed:7,time:'night',sky:'rain',late:false,change:(h)=>{for(const l of h.lamps)if(l.y<2.8)l.on=true}}", shots: [
    ["b05","put(T(0),R.front.x+.9,-.55,-1.2,{y:R.me.y});put(T(1),R.front.x+1.6,-.7,-1.4,{y:R.me.y});put(T(2),R.front.x+2.3,-.8,-1.5,{y:R.me.y,hold:'low'});only(...R.team.list,A(0));put(A(0),R.front.x,3.2,3.1,{y:0});me(R.front.x-.75,-.6,.9);await settle(.5)","(()=>{V.eye.go('above');V.eye.far=.62;V.eye.plain=1;V.eye.nudge=[0,0,-2.2];V.eye.turn=0;for(let i=0;i<120;i++)V.eye.place(.05,st.cam);V.eye.place(.01,st.cam);return{pov:'above',ex:1.9}})()"],
    ["b06","dim(.2);V.eye.go('cine');only(T(0));put(T(0),R.front.x+.9,-.55,-1.2,{y:R.me.y,hold:'aim'});T('me').away=true;await settle(1)","(()=>{const b=V.bodies.get(T(0)),m=b.muzzle,H=b.at('RightHand');return{p:[H.x-.25,H.y+.02,H.z-.62],at:[H.x-.12,H.y+.03,H.z],fov:30,ex:1.2}})()"]
  ] },
  // The last room: a restaurant after closing time, one lamp, nine metres between them.
  { name: "last-i", chain: 1, set: "{seed:2600005,time:'night',sky:'rain',late:false,up:true,tricks:['shield'],change:(h)=>{h.items.forEach((q)=>{if(Math.hypot(q.x-8.9,q.z-4.4)<1&&q.x>8.2)q.y=-9});h.lamps.forEach((l,i)=>(l.on=i===5||i===6))}}", shots: [
    ["e01","const D=R.doors.list.filter(d=>Math.abs(d.z-8)<.2&&d.x<1.5)[0];D.d.open=1.45;st.turn(D.id,1.45);await relight();only(T(0));put(T(0),.75,11.4,3.14,{y:0});T('me').away=true;await settle(.8);return [D.x,D.z]","{p:[.62,1.45,13.6],at:[.75,1.3,8],fov:40,ex:1.3}"],
    ["e02","W.A=()=>R.people.find(p=>p.look==='a10');const p=A(0),q=N(0);only(p,q);p.gun='pistol';V.event('sidearm',{p});const Y=-1.33;put(p,9.45,4.7,Y,{y:0,mode:'shield',cap:q,lean:.6,hold:'aim',clip:'stand'});put(q,9.16,4.77,Y,{y:0,hold:'held',clip:'stand',mode:'held',holder:p});R.tricks.place(Object.assign(p,{mid:{x:9.3,z:4.73}}));T('me').away=true;await settle(1.2);return q.look","{p:[5.2,1.35,6.0],at:[9.2,1.3,4.75],fov:36,ex:1.6}"],
    ["e03","","{p:[7.7,1.55,5.35],at:[9.25,1.5,4.75],fov:30,ex:1.6}"],
    ["e04","dim(.2);put(T(0),.85,6.9,1.82,{y:0,hold:'aim'});await settle(.8)","{p:[2.25,1.62,6.95],at:[.95,1.6,6.85],fov:28,ex:2}"],
    ["e06","await settle(.3);fire(T(0),9)","{p:[5.1,1.6,.55],at:[5.2,1.3,6],fov:50,ex:1.7}"],
    ["e05","T(0).away=true;R.me.ads=1;R.me.focus.e=1;me(.85,6.9,1.8,{y:0,nvg:false});await settle(.5);const p=A(0),H=V.bodies.get(p).at('Head'),e=R.me.head(),d=[H.x-e[0],H.y+.07-e[1],H.z-e[2]];me(.85,6.9,Math.atan2(d[0],d[2]),{y:0,nvg:false});R.me.pitch=Math.atan2(d[1],Math.hypot(d[0],d[2]));V.eye.go('me');await settle(.6)","{pov:'me',fov:20,ex:1.7}"],
    ["e07","const q=N(0);R.me.ads=0;R.me.focus.e=0;V.eye.go('cine');T('me').away=true;only(q,T(0));q.holder=null;put(q,9.2,4.8,-1.4,{y:0,hold:'none',clip:'cower',mode:'cower'});put(T(0),6.4,5.0,1.65,{y:0,hold:'low'});await settle(.8)","{p:[10.3,1.25,3.6],at:[7.6,1.05,5.2],fov:42,ex:1.6}"]
  ] },
  { name: "squad-i", set: "{seed:7,time:'night',late:false,wear:{camo:'gold'},same:1}", shots: [
    ["d-squad","studio({man:'all',slot:null,up:true,spin:0,x:0,y:0,w:.9,h:.95},.35)",""]
  ] },
  { name: "wall-j", set: "{seed:1000003,time:'night',late:false}", shots: [
    ["c33b","const D=R.breach.walls.filter(w=>w.y<1)[0];T('me').away=true;only(T(0),T(1));for(const[i,s]of[[0,-.25],[1,.5]])put(T(i),D.x-D.ox*(1.3+i*.7)+D.cx*s,D.z-D.oz*(1.3+i*.7)+D.cz*s,Math.atan2(D.ox,D.oz),{y:0});R.breach.blow(D);D.charge=null;V.event('boom',{D,x:D.x,y:1.1,z:D.z,dir:[D.ox,0,D.oz]});await relight();await settle(.2);fire(T(0),6)","(()=>{const D=R.breach.walls.filter(w=>w.y<1)[0];return{p:[D.x+D.ox*2.6+D.cx*.7,1.0,D.z+D.oz*2.6+D.cz*.7],at:[D.x,1.2,D.z],fov:58,ex:1.3}})()"]
  ] },
  { name: "train-j", set: "{seed:2900002,time:'night',late:false}", shots: [
    ["c16","only(A(0));put(A(0),11.6,18.3,-1.57,{y:0});me(6.4,18.3,1.57,{y:0,nvg:false});V.eye.go('me');await settle(.5);fire(null)","{pov:'me',fov:62,keep:1}"]
  ] },
  { name: "hall-j", set: "{seed:1000003,time:'night',late:false}", shots: [
    ["c13","R.cut('me');st.on=h.lamps.map(l=>l.on);await relight();only(T(0),A(0));put(T(0),7.95,6.2,3.1,{y:0});put(A(0),9.0,2.2,0,{y:0});me(9.1,9.4,3.12,{y:0,nvg:true});V.eye.go('me');await settle(1)","{pov:'me',fov:58}"]
  ] },
  { name: "ropes-j", set: "{seed:1000003,time:'night',sky:'rain',way:'roof',late:false}", shots: [
    ["c10","await play(.9)","(()=>{const m=R.me;return{p:[m.x-.9,m.y+3.4,m.z+2.3],at:[m.x,m.y-3.2,m.z+.3],fov:58,ex:1.7}})()"]
  ] },
  { name: "dinerup-j", set: "{seed:2700002,time:'night',late:false}", shots: [
    ["d06","only(...R.team.list,A(0),A(1));put(T(0),5.6,2,-1.4,{y:0});put(T(1),7,4,-1.6,{y:0});put(T(2),9.6,1.6,-1.2,{y:0});put(A(0),3,2.6,1.5,{y:0});put(A(1),2.4,4.6,1.5,{y:0});me(8.6,3,-1.5,{y:0});await settle(.5);fire(T(0))","(()=>{V.eye.go('above');V.eye.far=0.6;V.eye.nudge=null;for(let i=0;i<120;i++)V.eye.place(.05,st.cam);V.eye.place(.01,st.cam);return{pov:'above',ex:1.2}})()"]
  ] },
  { name: "low-j", set: "{seed:2800004,time:'night',sky:'rain',late:false}", shots: [
    ["c09","only(T(0),T(1));put(T(0),4.9,4.4,1.1,{y:0});put(T(1),3.4,3.2,1.2,{y:0});T('me').away=true;await settle(.8);fire(T(0),4)","{p:[8.4,.35,5.9],at:[4.6,1.25,4.2],fov:56}"]
  ] },
  { name: "manor-j", set: "{seed:1100002,time:'night',late:false}", shots: [
    ["c29","only(...R.team.list);put(T(0),R.front.x-.6,-2.2,.1,{y:h.gy});put(T(1),R.front.x+.8,-3,-.1,{y:h.gy});put(T(2),R.front.x-.2,-4,0,{y:h.gy});T('me').away=true;await settle(.7)","{p:[R.front.x-5.4,.7,-10.5],at:[R.front.x+1,3.6,0],fov:56}"]
  ] },
  { name: "mallup-j", set: "{seed:3200002,time:'night',late:false,change:some}", shots: [
    ["c23","only(...R.team.list);put(T(0),10.6,8.4,3.1,{y:0});put(T(1),12.7,7,3.1,{y:0});put(T(2),11.7,10,3.1,{y:0});T('me').away=true;await settle(.8)","{p:[14.2,3.2,2.4],at:[11,.9,9],fov:62,ex:2}"]
  ] },
  { name: "golds-j", set: "{seed:800003,time:'night',late:false,change:lit}", shots: [
    ["c17","only(...R.team.list);put(T(0),8.6,2.9,1.57,{y:0,clip:\"walk\",t:4});put(T(1),8.0,4.2,1.5,{y:0,clip:\"walk\",t:14});T(2).away=true;T('me').away=true;R.smoke.pop({x:8.2,y:0,z:2.2,id:1});R.smoke.pop({x:8.4,y:0,z:4.6,id:2});for(let i=0;i<280;i++)R.smoke.step(1/60);await settle(1)","{p:[11.8,1.0,3.9],at:[8.4,1.25,3.2],fov:46,n:8,dt:.02}"]
  ] },
  { name: "trailer-j", set: "{seed:1400002,time:'night',late:false}", shots: [
    ["c08","only(...R.team.list);put(T(0),R.front.x+1,-1.6,-.4,{y:h.gy});put(T(1),R.front.x+2.1,-2.2,-.6,{y:h.gy});put(T(2),R.front.x-1,-2,.4,{y:h.gy});T('me').away=true;await settle(.7)","{p:[R.front.x+6,.8,-8],at:[R.front.x,1.5,0],fov:48}"]
  ] },
  { name: "boards-j", set: "{seed:2503001,time:'night',late:false,team:false,kit:kit('halberd')}", shots: [
    ["d05","let best;for(const b of R.range.list){const y=R.range.yaw(b);for(const d of[3.6,3.2,2.8,2.4]){const x=b.x+Math.sin(y)*d,z=b.z+Math.cos(y)*d,q=h.rooms.find(q=>x>q.x0+.4&&x<q.x1-.4&&z>q.z0+.4&&z<q.z1-.4);const w=st.world.ray(x,1.4,z,-Math.sin(y),1e-9,-Math.cos(y),d-.1);if(q&&!w&&b.foe&&(!best||d>best.d))best={b,x,z,y,d};}}const{b,x,z,y}=best;me(x,z,y+Math.PI-.14,{y:0,nvg:false});R.me.pitch=-.04;V.eye.go('me');await settle(.5);for(const[u,v]of[[.02,1.3],[-.05,1.22],[.06,1.38]]){const e=R.me.head(),t=[b.x+Math.cos(y)*u-e[0],b.y+v-e[1],b.z-Math.sin(y)*u-e[2]],l=Math.hypot(...t);R.range.shot(e,t.map(k=>k/l),R.me.G);}for(const[k,d]of R.take())if(k==='board')V.event(k,d);b.down=false;fire(null);return best.d","{pov:'me',fov:62,keep:1}"]
  ] },
  { name: "eyes-j", set: "{seed:7,time:'night',sky:'rain',late:false}", shots: [
    ["b03","only(A(0));put(A(0),R.front.x-.1,2.7,2.75,{y:0,hold:'low',clip:'stand',headYaw:.3});T('me').away=true;await settle(1);FX.fp.set(R.front.x-.9,1.75,1.7);FX.fc.set(1,.72,.42).multiplyScalar(.07);FX.flash=1;FX.fr=.001","{p:[R.front.x-.55,1.62,1.5],at:[R.front.x-.05,1.58,2.7],fov:32,ex:3.2}"]
  ] },
  { name: "order-j", set: "{seed:200005,time:'night',late:false,change:lit}", shots: [
    ["c26x","only(T(0),T(1));put(T(0),7.6,2.6,-.3,{y:0});put(T(1),9.6,3,.2,{y:0});me(8.55,.9,0,{y:0,nvg:false});V.eye.go('me');await settle(.3);const O=R.team.orders,s=O.look();R.me.point=s;if(s)s.pick='clear';await settle(.6);return s&&[s.best,s.p]","{pov:'me',fov:62}"]
  ] },
  { name: "camo2-ember-j", set: "{seed:7,time:'night',late:false,wear:{camo:'ember'}}", shots: [
    ["d-camo-ember","studio({man:'s1',slot:'vest',up:true,spin:0,x:0,y:0,w:.9,h:1.25},.3)",""]
  ] },
  { name: "camo2-hex-j", set: "{seed:7,time:'night',late:false,wear:{camo:'hex'}}", shots: [
    ["d-camo-hex","studio({man:'s1',slot:'vest',up:true,spin:0,x:0,y:0,w:.9,h:1.25},.3)",""]
  ] },
  { name: "camo2-tiger-j", set: "{seed:7,time:'night',late:false,wear:{camo:'tiger'}}", shots: [
    ["d-camo-tiger","studio({man:'s1',slot:'vest',up:true,spin:0,x:0,y:0,w:.9,h:1.25},.3)",""]
  ] },
  { name: "camo2-redpixel-j", set: "{seed:7,time:'night',late:false,wear:{camo:'redpixel'}}", shots: [
    ["d-camo-redpixel","studio({man:'s1',slot:'vest',up:true,spin:0,x:0,y:0,w:.9,h:1.25},.3)",""]
  ] },
  { name: "camo2-gold-j", set: "{seed:7,time:'night',late:false,wear:{camo:'gold'}}", shots: [
    ["d-camo-gold","studio({man:'s1',slot:'vest',up:true,spin:0,x:0,y:0,w:.9,h:1.25},.3)",""]
  ] },
  { name: "camo2-viper-j", set: "{seed:7,time:'night',late:false,wear:{camo:'viper'}}", shots: [
    ["d-camo-viper","studio({man:'s1',slot:'vest',up:true,spin:0,x:0,y:0,w:.9,h:1.25},.3)",""]
  ] },
];
