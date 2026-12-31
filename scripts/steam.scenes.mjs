// The three scenes for the Steam pictures: who stands where, the smoke, and each lamp by itself (steam.mjs draws one picture for each lamp, tools/steam.py adds them together).
const wear = `wear:{camo:'black',web:'black',cover:'black',alpha:'off',bravo:'off',me:{head:'high',face:'knit',eyes:'none',neck:'scarf',nvg:'quad',gloves:'black',boots:'black'},s1:{head:'high',face:'half',neck:'scarf',nvg:'quad',gloves:'black',boots:'black',eyes:'none',badge:'chevron'},s2:{head:'high',face:'skull',neck:'scarf',nvg:'quad',gloves:'black',boots:'black'},s3:{head:'full',face:'knit',neck:'scarf',nvg:'quad',gloves:'black',boots:'black'}}`;
const set = `{seed:3100002,time:'night',late:false,tricks:false,change:(h)=>{for(const l of h.lamps)l.on=false},${wear}}`;
const L = [['none', `{gain:3}`], ['back', `{gain:2,spot:{at:[12.6,.6,8.4],to:[12.2,1.7,3.6],k:50,ang:1.05,soft:.8}}`], ['rimR', `{gain:2,spot:{at:[8.6,2.9,5.6],to:[12.4,1.4,3.6],k:14,ang:.9,soft:1}}`], ['rimL', `{gain:2,spot:{at:[16.6,2.9,4.6],to:[12.0,1.4,3.6],k:14,ang:.9,soft:1}}`], ['up', `{gain:2,spot:{at:[14.6,.3,1.6],to:[11.8,1.6,3.8],k:7,ang:.9,soft:1.2}}`], ['key', `{gain:2,spot:{at:[10.6,2.9,1.2],to:[12,1.5,3.6],k:7,ang:.9,soft:1.2}}`]];
const pre = `h.lamps.forEach(l=>l.on=false);st.on=h.lamps.map(()=>false);hide();V.stop=(a,d)=>({a,b:a.clone().addScaledVector(d,40),n:new THREE.Vector3(0,1,0)});only(...R.team.list);R.me.dot=0;`;
const fog = `await settle(1);R.smoke.pop({x:9,y:.1,z:6.3,id:901});R.smoke.pop({x:12,y:.1,z:6.8,id:902});R.smoke.pop({x:15,y:.1,z:6.4,id:903});R.smoke.pop({x:18,y:.1,z:6.6,id:904});for(let i=0;i<210;i++)R.smoke.step(1/30)`;
const hero = `put(T(0),12.3,3.4,2.0,{y:0,hold:'aim'});put(T(1),10.5,4.3,1.95,{y:0,clip:'walk',t:11,hold:'aim'});put(T(2),13.35,6.7,2.05,{y:0,clip:'walk',t:18,hold:'aim'});me(9.3,5.0,1.9,{y:0});`;
const wide = `put(T(0),12.3,3.5,2.05,{y:0,hold:'aim'});T(1).away=T(2).away=true;me(9,-30,1.9,{y:0});T('me').away=true;`;
// the capsule: the same smoke, seen from the front
const cap = `put(T(0),13,3.2,3.1416,{y:0,hold:'low'});put(T(1),12.3,5.2,3.05,{y:0,clip:'walk',t:11,hold:'aim'});put(T(2),13.75,5.0,3.25,{y:0,clip:'walk',t:18,hold:'aim'});me(9,-30,1.9,{y:0});T('me').away=true;`;
const C = [['none', `{gain:3}`], ['back', `{gain:2,spot:{at:[13,.6,7.6],to:[13,1.9,3.2],k:40,ang:.95,soft:.8}}`], ['rimL', `{gain:2,spot:{at:[14.5,2.8,4.6],to:[13,1.6,3.2],k:8,ang:.9,soft:1}}`], ['rimR', `{gain:2,spot:{at:[11.5,2.8,4.6],to:[13,1.6,3.2],k:8,ang:.9,soft:1}}`], ['key', `{gain:2,spot:{at:[11.7,2.5,1.8],to:[13,1.6,3.2],k:4,ang:.8,soft:1.5}}`], ['up', `{gain:2,spot:{at:[13.9,.3,2.0],to:[13,1.6,3.2],k:4,ang:.8,soft:1.5}}`]];
export default {
  hero: { w: 1920, h: 620, set, run: pre + hero + fog, pics: [{ name: 'a', cam: `{p:[13.6,1.05,.3],at:[13.15,1.32,4],fov:27}`, lights: L }] },
  wide: { w: 920, h: 430, set, run: pre + wide + fog, pics: [{ name: 'a', cam: `{p:[13.65,1.32,1.3],at:[13.0,1.5,4],fov:26}`, lights: L }] },
  cap: { w: 600, h: 900, set, run: pre + cap + fog, pics: [{ name: 'a', cam: `{p:[13,1.2,1.5],at:[13,1.255,3.2],fov:44}`, lights: C }] },
};
